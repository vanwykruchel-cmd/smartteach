/* ==========================================================================
   SmartTeach — the trial runner
   One screen, one instruction, one response. Everything that matters
   pedagogically lives here:
     · guided start — level 1 still asks the child to choose between two very
       different things, but the right one is highlighted so they succeed
     · systematic prompt fading — full → partial → gestural → independent
     · error correction — a wrong touch removes a distractor and re-asks,
       it never scolds and never ends the trial
     · every response is recorded with the prompt level in force at the time
   ========================================================================== */
(function (w, d) {
  'use strict';

  var C = w.CURRICULUM, E = w.ENGINE, S = w.SOUND, STORE = w.STORE;

  var PROMPT_ORDER = ['independent', 'gestural', 'partial', 'full'];

  var session = null;
  var timers = [];

  function el(tag, cls, text) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function clearTimers() { timers.forEach(clearTimeout); timers.forEach(clearInterval); timers = []; }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  /* ====================================================================
     Session lifecycle
     ==================================================================== */
  /* opts.mode === 'probe' turns this into an assessment rather than a lesson:
     no prompts, no error correction, no rewards, and the level climbs until
     the child stops succeeding. Teaching and testing must not be the same
     thing, or the result describes the prompt rather than the child. */
  function start(skillId, host, callbacks, opts) {
    opts = opts || {};
    var p = STORE.active();
    var skill = C.skill(skillId);
    var rec = STORE.skillRecord(p, skillId);
    var settings = p.settings;

    if (opts.mode === 'probe') return startProbe(p, skill, rec, settings, host, callbacks, opts);

    /* This week's plan overrides the stored level, once, the first time the
       skill is opened in that week. This is how the weekly review actually
       changes what the child is given rather than just being a document. */
    var planEntry = w.PLANNER ? w.PLANNER.planFor(p, skillId) : null;
    if (planEntry && rec.appliedWeek !== planEntry.weekOfApplied) {
      rec.level = planEntry.level;
      rec.appliedWeek = planEntry.weekOfApplied;
      STORE.commit();
    }

    var total = (planEntry && planEntry.trialsPerSession) || settings.trialsPerSession || 10;

    session = {
      profile: p,
      skill: skill,
      rec: rec,
      plan: planEntry,
      focusItems: planEntry ? planEntry.focusItems : null,
      level: rec.level,
      lv: E.levelOf(skill, rec.level),
      settings: settings,
      total: total,
      shape: buildShape(total, rec.level, skill.levels.length, skill),
      index: 0,
      rows: [],
      tokens: 0,
      lastItem: null,
      host: host,
      cb: callbacks || {},
      startedAt: Date.now()
    };
    renderShell();
    nextTrial();
  }

  /* ------------------------------------------------------------------
     The shape of a session.
     A block of identical trials is not a lesson. Every session runs an arc:

       warm-up   one level down — opens with success, which is what gets a
                 reluctant child to engage at all (behavioural momentum)
       teaching  the working level, with help fading ACROSS the block from
                 most to least, so by the end the child is doing more of it
                 themselves than they were at the start
       stretch   one level up, explicitly NOT counted towards the criterion,
                 so trying something harder can never cost them anything

     Only the teaching block decides whether the level moves.
     ------------------------------------------------------------------ */
  function buildShape(total, level, top, skill) {
    var warmN    = total >= 6 ? Math.max(1, Math.round(total * 0.2)) : 1;
    var stretchN = total >= 6 ? Math.max(1, Math.round(total * 0.2)) : 0;
    var teachN   = Math.max(1, total - warmN - stretchN);

    var base = E.levelOf(skill, level).prompt;
    var baseIdx = PROMPT_ORDER.indexOf(base);
    var out = [];
    var i;

    for (i = 0; i < warmN; i++) {
      out.push({ phase: 'warm', level: Math.max(1, level - 1) });
    }
    for (i = 0; i < teachN; i++) {
      var frac = teachN > 1 ? i / (teachN - 1) : 1;
      /* most-to-least within the block: the level's own prompt, then one step
         less help, then none at all */
      var idx = frac < 0.34 ? baseIdx : (frac < 0.7 ? Math.max(0, baseIdx - 1) : 0);
      out.push({ phase: 'teach', level: level, prompt: PROMPT_ORDER[idx] });
    }
    for (i = 0; i < stretchN; i++) {
      out.push({ phase: 'stretch', level: Math.min(top, level + 1) });
    }
    return out;
  }

  function startProbe(p, skill, rec, settings, host, callbacks, opts) {
    var startLevel = opts.startLevel || 1;
    session = {
      profile: p,
      skill: skill,
      rec: rec,
      settings: settings,
      mode: 'probe',
      probe: {
        level: startLevel,
        top: skill.levels.length,
        blockSize: opts.blockSize || 3,
        passMark: opts.passMark || 2,
        maxTrials: opts.maxTrials || 18,
        blockCorrect: 0,
        blockCount: 0,
        used: 0,
        ceiling: 0,          // highest level passed; 0 means "not yet at level 1"
        blocks: [],
        items: []
      },
      level: startLevel,
      lv: E.levelOf(skill, startLevel),
      total: opts.maxTrials || 18,
      index: 0,
      rows: [],
      tokens: 0,
      host: host,
      cb: callbacks || {},
      startedAt: Date.now()
    };
    renderShell();
    nextTrial();
  }

  function stop() {
    clearTimers();
    stopCatch();
    if (S) S.stop();
    session = null;
  }

  function renderShell() {
    var host = session.host;
    host.innerHTML = '';
    host.className = 'play strand-' + session.skill.strand;

    var bar = el('div', 'play__bar');

    var back = el('button', 'icon-round');
    back.type = 'button';
    back.innerHTML = '<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 30l40 40M70 30L30 70" stroke="currentColor" stroke-width="10" stroke-linecap="round"/></svg>';
    back.setAttribute('aria-label', 'Leave this activity');
    back.addEventListener('click', function () { confirmLeave(); });
    bar.appendChild(back);

    session.dots = el('div', 'dots');
    session.dots.setAttribute('role', 'img');
    bar.appendChild(session.dots);

    if (session.mode === 'probe') {
      var tag = el('span', 'chip', 'Starting Point Check');
      bar.appendChild(tag);
      var name = el('span', 'muted', session.skill.name);
      bar.appendChild(name);
      host.appendChild(bar);
      session.stage = el('div', 'stage');
      host.appendChild(session.stage);
      drawDots();
      return;
    }

    /* First / Then — a universal visual support in special-education rooms */
    var ft = el('div', 'first-then');
    var f = el('div', 'ft-card');
    f.innerHTML = '<b>First</b><span aria-hidden="true">' + w.ART.svg(strandGlyph(session.skill)) + '</span>';
    var arrow = el('div', 'ft-arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    var t = el('div', 'ft-card');
    t.innerHTML = '<b>Then</b><span aria-hidden="true">' + w.ART.svg(session.settings.reinforcer || 'balloon') + '</span>';
    ft.appendChild(f); ft.appendChild(arrow); ft.appendChild(t);
    ft.setAttribute('aria-label', 'First ' + session.skill.name + ', then a break');
    bar.appendChild(ft);

    session.tokenBoard = el('div', 'tokens');
    session.tokenBoard.setAttribute('aria-label', 'Stars earned');
    bar.appendChild(session.tokenBoard);

    host.appendChild(bar);

    session.stage = el('div', 'stage');
    host.appendChild(session.stage);

    drawDots();
    drawTokens();
  }

  function strandGlyph(skill) {
    var s = C.strand(skill.strand);
    return s ? s.icon : 'book';
  }

  function drawDots() {
    var box = session.dots;
    box.innerHTML = '';

    if (session.mode === 'probe') {
      var pr = session.probe;
      for (var b = 0; b < pr.blockSize; b++) {
        var pd = el('span', 'dot');
        if (b < pr.blockCount) pd.setAttribute('data-state', 'ok');
        else if (b === pr.blockCount) pd.setAttribute('data-state', 'now');
        box.appendChild(pd);
      }
      box.setAttribute('aria-label', 'Question ' + (pr.blockCount + 1) + ' of ' + pr.blockSize + ' at step ' + pr.level);
      return;
    }

    for (var i = 0; i < session.total; i++) {
      var dot = el('span', 'dot');
      var step = session.shape ? session.shape[i] : null;
      if (step) dot.setAttribute('data-phase', step.phase);
      var row = session.rows[i];
      if (row) dot.setAttribute('data-state', row.atLevel ? 'ok' : 'help');
      else if (i === session.index) dot.setAttribute('data-state', 'now');
      box.appendChild(dot);
    }
    var phaseName = session.step ? ({ warm: 'warm-up', teach: 'main', stretch: 'stretch' })[session.step.phase] : 'main';
    box.setAttribute('aria-label', 'Question ' + Math.min(session.index + 1, session.total) + ' of ' + session.total + ', ' + phaseName);
  }

  function drawTokens() {
    var goal = session.settings.tokenGoal || 5;
    var box = session.tokenBoard;
    box.innerHTML = '';
    for (var i = 0; i < goal; i++) {
      var tk = el('span', 'token');
      tk.innerHTML = w.ART.svg('token');
      tk.setAttribute('aria-hidden', 'true');
      if (i < session.tokens) tk.setAttribute('data-earned', 'true');
      box.appendChild(tk);
    }
    var goalIcon = el('span', 'tokens__goal');
    goalIcon.innerHTML = w.ART.svg(session.settings.reinforcer || 'balloon');
    goalIcon.setAttribute('aria-hidden', 'true');
    box.appendChild(goalIcon);
    box.setAttribute('aria-label', session.tokens + ' of ' + goal + ' stars earned');
  }

  function confirmLeave() {
    clearTimers();
    stopCatch();
    if (S) S.stop();
    if (session.cb.onExit) session.cb.onExit();
  }

  /* ====================================================================
     Catching — the same content, in motion

     Items drift down the screen and have to be caught before they land.
     Deliberate design choices, all of which matter for this population:
       · a missed item lands softly and is simply sent again — no failure
       · a wrong tap does nothing but a small wobble — no penalty, no noise
       · there is no timer on screen and no score to lose
       · the field keeps flowing between questions rather than resetting, so
         the screen never blanks and restarts under the child
     ==================================================================== */
  var FALL = null;

  /* The session arc applies to catching too — it just changes the speed and
     the number on screen as the session goes on, instead of redrawing. */
  function syncPhase() {
    session.step = session.shape[Math.min(session.index, session.shape.length - 1)];
    session.level = session.step.level;
    session.lv = E.levelOf(session.skill, session.level);
  }

  function startCatch() {
    var stage = session.stage;
    stage.innerHTML = '';

    session.sdRow = el('div', 'sd');
    stage.appendChild(session.sdRow);

    var field = el('div', 'fallfield');
    field.setAttribute('aria-label', 'Things falling down the screen. Touch the right one before it lands.');
    stage.appendChild(field);

    var tray = el('div', 'fallfield__tray');
    tray.setAttribute('aria-hidden', 'true');
    field.appendChild(tray);

    var row = el('div', 'btn-row btn-row--center');
    var brk = el('button', 'btn btn--ghost');
    brk.type = 'button';
    brk.innerHTML = w.ART.svg('pause') + ' I need a break';
    brk.addEventListener('click', pauseCatch);
    row.appendChild(brk);
    stage.appendChild(row);

    FALL = {
      field: field,
      items: [],
      nextSpawn: 0,
      clock: 0,
      last: 0,
      raf: null,
      paused: false,
      seq: 0
    };
    newCatchTarget();
    FALL.onVisible = function () { if (FALL) FALL.last = 0; };
    d.addEventListener('visibilitychange', FALL.onVisible);
    FALL.raf = w.requestAnimationFrame(fallTick);
  }

  /* Pick something new to look for. The target holds for several catches so
     the child is not re-reading the instruction every two seconds. */
  function newCatchTarget() {
    var kind = session.skill.catchKind;
    var pool = catchPool(kind);
    var lv = session.lv;
    var target = E.pick(pool);

    session.catch = {
      kind: kind,
      target: target,
      pool: pool,
      distractors: buildDistractors(kind, target, pool, lv.distract),
      needTwo: !!lv.needTwo,
      pending: 0,
      runLeft: 3 + Math.floor(Math.random() * 2)   // catches before the target changes
    };
    announceCatch();
  }

  function catchPool(kind) {
    if (kind === 'color') return C.COLORS.map(function (c) { return { id: c.id, label: c.name, hex: c.hex }; });
    if (kind === 'numeral') return E.range(0, 10).map(function (n) { return { id: n, label: String(n) }; });
    return C.LETTERS.map(function (l) { return { id: l, label: l }; });
  }

  function buildDistractors(kind, target, pool, mode) {
    var key = kind === 'color' ? 'color' : (kind === 'numeral' ? 'numeral' : 'letter');
    return E.distractors(key, target.id, pool, 6, mode);
  }

  function announceCatch() {
    var c = session.catch;
    var word = c.kind === 'color' ? c.target.label
             : (c.kind === 'numeral' ? 'number ' + c.target.label : 'letter ' + c.target.label);
    var sd = 'Catch ' + (c.needTwo ? 'two ' : 'the ') + word + (c.needTwo ? 's' : '') + '.';
    var speak = 'Catch ' + (c.needTwo ? 'two ' : 'the ') + word;

    session.sdRow.innerHTML = '';
    session.sdRow.appendChild(el('span', null, sd));

    /* a small sample of what to look for, held beside the instruction */
    var chip = el('span', 'sd__sample');
    chip.appendChild(catchFace(c.target, c.kind));
    session.sdRow.appendChild(chip);

    var replay = el('button', 'sd__replay');
    replay.type = 'button';
    replay.innerHTML = w.ART.svg('speaker');
    replay.setAttribute('aria-label', 'Say that again');
    replay.addEventListener('click', function () { if (S) S.say(speak); });
    session.sdRow.appendChild(replay);

    session.trial = { correctId: c.target.id, speak: speak, sd: sd };
    if (S && session.settings.audio) later(function () { S.say(speak); }, 200);
  }

  function catchFace(item, kind) {
    if (kind === 'color') {
      var sw = el('span', 'fall__swatch');
      sw.style.background = item.hex;
      return sw;
    }
    return el('span', 'fall__glyph', item.label);
  }

  /* How much help this point in the session is meant to be giving. */
  function helpNow() {
    return (session.step && session.step.prompt) || session.lv.prompt || 'independent';
  }

  function spawnFallingItem() {
    var c = session.catch;
    var lv = session.lv;
    var onScreen = lv.onScreen || 1;
    if (FALL.items.length >= onScreen) return;

    /* keep at least one target in play, otherwise there is nothing to do */
    var targetsOut = FALL.items.filter(function (i) { return i.isTarget; }).length;
    var wantTarget = targetsOut < (c.needTwo ? 2 : 1) || Math.random() < 0.4;
    var data = wantTarget ? c.target : (c.distractors.length ? E.pick(c.distractors) : c.target);
    var isTarget = String(data.id) === String(c.target.id);

    var node = el('button', 'fall' + (isTarget ? ' fall--target' : ''));
    node.type = 'button';
    node.setAttribute('aria-label', data.label);
    node.appendChild(catchFace(data, c.kind));

    /* The right one wears a halo whenever this point in the session is
       scheduled to give help — the same fade that runs on the still games. */
    if (isTarget && helpNow() !== 'independent') node.setAttribute('data-prompt', 'show');

    var w0 = FALL.field.clientWidth || 600;
    var item = {
      node: node,
      id: ++FALL.seq,
      isTarget: isTarget,
      x: 6 + Math.random() * Math.max(1, w0 - 108),
      y: -90,
      born: Date.now(),
      /* How long this item should take to cross the field, NOT a pixel speed.
         The pixel speed is worked out fresh every frame, because the field can
         be zero-height on the very first frame and can change size at any time
         if the tablet is rotated. */
      fallSec: session.lv.fallSec || 10
    };
    node.addEventListener('click', function (ev) { ev.preventDefault(); tapFalling(item); });
    FALL.items.push(item);
    FALL.field.appendChild(node);
  }

  function fallTick(now) {
    if (!session || !FALL) return;
    FALL.raf = w.requestAnimationFrame(fallTick);
    if (FALL.paused) { FALL.last = now; return; }

    /* Clamped, so a screen lock or a backgrounded tab does not resume with one
       enormous jump that drops everything at once. */
    var dt = FALL.last ? Math.min(64, now - FALL.last) : 16;
    FALL.last = now;
    stepFall(dt);
  }

  /* The motion itself, separated from the frame source so it can be driven by
     a test as well as by the browser's animation clock. */
  function stepFall(dt) {
    if (!session || !FALL) return;
    var h = FALL.field.clientHeight || 400;
    if (h < 160) return;          // not laid out yet — wait rather than crawl

    for (var i = FALL.items.length - 1; i >= 0; i--) {
      var it = FALL.items[i];
      if (it.held) continue;      // caught, waiting for its partner
      it.y += (h / (it.fallSec * 1000)) * dt;
      it.node.style.transform = 'translate(' + it.x + 'px,' + it.y + 'px)';
      if (it.y >= h - 84) landFalling(it, i);
    }

    /* An item landing can be the last question of the session, which tears the
       field down from inside the loop above. */
    if (!session || !FALL) return;

    FALL.clock = (FALL.clock || 0) + dt;
    if (FALL.clock >= FALL.nextSpawn) {
      spawnFallingItem();
      var gap = Math.max(450, (session.lv.fallSec || 10) * 1000 / ((session.lv.onScreen || 1) + 1));
      FALL.nextSpawn = FALL.clock + gap;
    }
  }

  /* Reached the bottom. A target that lands is a miss — recorded, but it just
     comes round again, and nothing on screen says "wrong". */
  function landFalling(it, idx) {
    FALL.items.splice(idx, 1);
    respawnSoon();
    it.node.setAttribute('data-landed', 'true');
    var node = it.node;
    later(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 420);

    if (!it.isTarget) return;
    session.promptShown = 'gestural';       // it needed catching and was not caught
    session.attempts = 1;
    session.trialStart = it.born;
    record(false);
    session.index++;
    drawDots();
    if (session.index >= session.total) return finishCatch();
    syncPhase();
    if (--session.catch.runLeft <= 0) newCatchTarget();
  }

  /* The moment something leaves the screen, let the next one come. Waiting
     out a spawn timer with an empty screen is how a child loses the thread. */
  function respawnSoon() {
    if (FALL) FALL.nextSpawn = Math.min(FALL.nextSpawn, (FALL.clock || 0) + 260);
  }

  function tapFalling(it) {
    if (!FALL || FALL.paused) return;

    if (!it.isTarget) {
      /* wrong one: a wobble and nothing else. No sound, no mark, no cost. */
      it.node.setAttribute('data-wobble', 'true');
      later(function () { it.node.removeAttribute('data-wobble'); }, 420);
      return;
    }

    var c = session.catch;
    if (c.needTwo && c.pending === 0) {
      /* first of a pair — hold it, wait for its partner */
      c.pending = 1;
      it.node.setAttribute('data-held', 'true');
      it.held = true;
      if (S) S.tap();
      return;
    }

    popFalling(it);
    if (c.needTwo) {
      c.pending = 0;
      FALL.items.filter(function (x) { return x.node.getAttribute('data-held') === 'true'; })
        .forEach(popFalling);
    }

    session.promptShown = helpNow();
    session.attempts = 0;
    session.trialStart = it.born;
    var row = record(true);

    if (S) S.correct();
    if (row.atLevel) {
      session.tokens++;
      drawTokens();
      if (session.tokens >= (session.settings.tokenGoal || 5)) {
        session.tokens = 0;
        drawTokens();
        w.CONFETTI && w.CONFETTI.burst();
        if (S) S.celebrate();
      }
    }

    session.index++;
    drawDots();
    if (session.index >= session.total) return finishCatch();
    syncPhase();
    if (--c.runLeft <= 0) newCatchTarget();
  }

  function popFalling(it) {
    var idx = FALL.items.indexOf(it);
    if (idx > -1) FALL.items.splice(idx, 1);
    respawnSoon();
    it.node.setAttribute('data-caught', 'true');
    var node = it.node;
    later(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 380);
  }

  function pauseCatch() {
    if (!FALL) return;
    FALL.paused = true;
    STORE.logTrial(session.profile, { at: Date.now(), skill: session.skill.id, type: 'break' });
    if (S) { S.stop(); if (session.settings.audio) S.say('Good asking. Take a break.'); }
    showFeedback('pause', 'Break time — tap when you are ready');
    var overlay = d.getElementById('feedback');
    function resume() {
      overlay.removeEventListener('click', resume);
      hideFeedback();
      if (FALL) { FALL.paused = false; FALL.last = 0; }
      if (session && session.trial && S && session.settings.audio) S.say(session.trial.speak);
    }
    overlay.addEventListener('click', resume);
  }

  function stopCatch() {
    if (!FALL) return;
    if (FALL.raf) w.cancelAnimationFrame(FALL.raf);
    if (FALL.onVisible) d.removeEventListener('visibilitychange', FALL.onVisible);
    FALL = null;
  }

  function finishCatch() {
    stopCatch();
    finish();
  }

  /* ====================================================================
     Trial
     ==================================================================== */
  function nextTrial() {
    clearTimers();
    if (session.index >= session.total) return finish();

    /* Catching runs as one continuous field rather than a series of separate
       screens, so it sets itself up once and then drives its own questions. */
    if (session.skill.game === 'catch' && session.mode !== 'probe') {
      syncPhase();
      if (!FALL) startCatch();
      return;
    }

    if (session.mode === 'probe') {
      session.level = session.probe.level;
      session.lv = E.levelOf(session.skill, session.level);
      session.step = null;
    } else {
      /* follow the session arc: warm-up, then teaching with fading help,
         then the uncounted stretch questions */
      session.step = session.shape[session.index] || session.shape[session.shape.length - 1];
      session.level = session.step.level;
      session.lv = E.levelOf(session.skill, session.level);
    }

    var trial = E.buildTrial(session.skill, session.level, session.settings, session.focusItems, session.lastItem);
    session.trial = trial;
    session.lastItem = String(trial.correctId);
    session.promptShown = 'independent';   // escalates if we have to help
    session.attempts = 0;
    session.removed = [];
    session.trialStart = Date.now();
    session.answered = false;

    renderTrial();
    drawDots();

    speakSD();
    if (session.mode !== 'probe') armPrompt();   // a probe never prompts
  }

  function speakSD() {
    if (S && session.settings.audio) later(function () { S.say(session.trial.speak); }, 250);
  }

  /* How much help this particular trial starts with. Usually the level's own
     setting, but the teaching block overrides it so that help fades across
     the session rather than staying flat for ten questions in a row. */
  function armPrompt() {
    var want = (session.step && session.step.prompt) || session.lv.prompt;
    if (want === 'full') { applyPrompt('full'); return; }
    if (want === 'partial') { later(function () { applyPrompt('partial'); }, 1400); return; }
    if (want === 'gestural') {
      var wait = (session.settings.promptDelaySec || 4) * 1000;
      later(function () { applyPrompt('gestural'); }, wait);
    }
    /* 'independent' arms nothing — the child may still ask via the help button */
  }

  function applyPrompt(levelName) {
    if (!session || session.answered) return;
    if (PROMPT_ORDER.indexOf(levelName) <= PROMPT_ORDER.indexOf(session.promptShown)) return;
    session.promptShown = levelName;

    var right = session.stage.querySelector('[data-choice="' + cssEscape(session.trial.correctId) + '"]');
    if (!right) return;

    if (levelName === 'full') {
      right.setAttribute('data-prompt', 'show');
      Array.prototype.forEach.call(session.stage.querySelectorAll('.target'), function (t) {
        if (t !== right) t.setAttribute('data-dim', 'true');
      });
    } else if (levelName === 'partial') {
      right.setAttribute('data-prompt', 'show');
    } else {
      right.setAttribute('data-prompt', 'pulse');
    }
  }

  function cssEscape(v) { return String(v).replace(/["\\]/g, '\\$&'); }

  /* ---------- rendering ---------- */
  function renderTrial() {
    var t = session.trial;
    var stage = session.stage;
    stage.innerHTML = '';

    /* instruction + replay */
    var sd = el('div', 'sd');
    sd.appendChild(el('span', null, t.sd));
    var replay = el('button', 'sd__replay');
    replay.type = 'button';
    replay.innerHTML = w.ART.svg('speaker');
    replay.setAttribute('aria-label', 'Say that again');
    replay.addEventListener('click', function () { if (S) S.say(t.speak); });
    sd.appendChild(replay);
    stage.appendChild(sd);

    /* supports */
    if (t.sample) stage.appendChild(renderSample(t.sample));
    if (t.strip) stage.appendChild(renderStrip(t.strip));
    if (t.countables) stage.appendChild(renderCountables(t.countables));
    if (t.addition) stage.appendChild(renderAddition(t.addition));
    if (t.order) stage.appendChild(renderSlots(t));
    if (session.skill.game === 'aac') stage.appendChild(renderAacStrip());

    /* choices */
    stage.appendChild(renderChoices(t));

    /* help + break, always reachable */
    var row = el('div', 'btn-row btn-row--center');
    if (session.mode !== 'probe' && session.lv.prompt === 'independent') {
      var help = el('button', 'btn btn--ghost');
      help.type = 'button';
      help.innerHTML = w.ART.svg('token') + ' Show me';
      help.addEventListener('click', function () { applyPrompt('gestural'); });
      row.appendChild(help);
    }
    var brk = el('button', 'btn btn--ghost');
    brk.type = 'button';
    brk.innerHTML = w.ART.svg('pause') + ' I need a break';
    brk.addEventListener('click', takeBreak);
    row.appendChild(brk);
    stage.appendChild(row);

    if (session.settings.switchAccess) startScanning();
  }

  function renderSample(sample) {
    var box = el('div', 'sample');
    if (sample.kind === 'swatch') {
      var sw = el('div', 'target__swatch');
      sw.style.background = sample.hex;
      box.appendChild(sw);
    } else if (sample.kind === 'picture') {
      var pic = el('div', 'target__pic');
      pic.innerHTML = w.ART.svg(sample.sym);
      box.appendChild(pic);
    } else if (sample.kind === 'numeral' || sample.kind === 'word') {
      box.appendChild(el('div', 'target__glyph', sample.label));
    }
    if (sample.label && sample.kind === 'picture') box.appendChild(el('div', 'sample__label', sample.label));
    return box;
  }

  function renderStrip(cells) {
    var box = el('div', 'strip');
    box.setAttribute('aria-label', 'Pattern so far');
    cells.forEach(function (c) {
      var cell = el('div', 'strip__cell');
      cell.style.background = c.hex;
      box.appendChild(cell);
    });
    var gap = el('div', 'strip__gap', '?');
    box.appendChild(gap);
    return box;
  }

  function renderCountables(cfg) {
    var wrapEl = el('div');
    var box = el('div', 'countables');
    var readout = el('div', 'count-readout');
    readout.setAttribute('aria-live', 'polite');
    var counted = 0;
    for (var i = 0; i < cfg.n; i++) {
      (function () {
        var b = el('button', 'countable');
        b.innerHTML = w.ART.svg(cfg.sym);
        b.type = 'button';
        b.setAttribute('aria-label', 'Object to count');
        b.addEventListener('click', function () {
          if (b.getAttribute('data-counted') === 'true') return;
          counted++;
          b.setAttribute('data-counted', 'true');
          b.setAttribute('data-n', String(counted));
          readout.textContent = String(counted);
          if (S) { S.tap(); if (session.settings.audio) S.say(String(counted), { rate: 1 }); }
        });
        box.appendChild(b);
      })();
    }
    wrapEl.appendChild(box);
    wrapEl.appendChild(readout);
    return wrapEl;
  }

  function renderAddition(cfg) {
    var row = el('div', 'sum-row');
    function group(n) {
      var g = el('div', 'sum-group');
      for (var i = 0; i < n; i++) {
        var s = el('span');
        s.innerHTML = w.ART.svg(cfg.sym);
        s.setAttribute('aria-hidden', 'true');
        g.appendChild(s);
      }
      g.setAttribute('aria-label', n + ' objects');
      return g;
    }
    row.appendChild(group(cfg.a));
    var op = el('div', 'sum-op', '+');
    op.setAttribute('aria-hidden', 'true');
    row.appendChild(op);
    row.appendChild(group(cfg.b));
    return row;
  }

  function renderSlots(t) {
    var box = el('div', 'slots');
    box.setAttribute('aria-label', 'Places for the numbers');
    session.slots = [];
    session.slotIndex = 0;
    t.order.forEach(function (n, i) {
      var slot = el('div', 'slot');
      if (i < (t.given || 0)) {
        slot.textContent = String(n);
        slot.setAttribute('data-filled', 'true');
        session.slotIndex = i + 1;
      }
      session.slots.push(slot);
      box.appendChild(slot);
    });
    if (session.slots[session.slotIndex]) session.slots[session.slotIndex].setAttribute('data-next', 'true');
    return box;
  }

  function renderAacStrip() {
    session.aacWords = [];
    var strip = el('div', 'aac-strip');
    session.aacStrip = strip;
    strip.appendChild(el('span', 'aac-strip__empty', 'Your message appears here'));
    strip.setAttribute('aria-live', 'polite');
    return strip;
  }

  function renderChoices(t) {
    var box = el('div', 'choices');
    var n = t.choices.length;
    var cols = n <= 2 ? n : (n <= 4 ? 2 : 3);
    box.style.setProperty('--cols', String(cols));
    session.choiceBox = box;

    t.choices.forEach(function (c) {
      var b = el('button', 'target');
      b.type = 'button';
      b.setAttribute('data-choice', String(c.id));

      if (c.kind === 'swatch') {
        var sw = el('div', 'target__swatch');
        sw.style.background = c.hex;
        b.appendChild(sw);
        if (c.label) b.appendChild(el('div', 'target__label', c.label));
        b.setAttribute('aria-label', c.label || String(c.id));
      } else if (c.kind === 'numeral' || c.kind === 'letter') {
        b.appendChild(el('div', 'target__glyph', c.label));
        b.setAttribute('aria-label', c.label);
      } else if (c.kind === 'word') {
        b.appendChild(el('div', 'target__word', c.label));
        b.setAttribute('aria-label', 'the word ' + c.label);
      } else if (c.kind === 'picture') {
        var cp = el('div', 'target__pic');
        cp.innerHTML = w.ART.svg(c.sym);
        b.appendChild(cp);
        if (c.label) b.appendChild(el('div', 'target__label', c.label));
        b.setAttribute('aria-label', c.label || 'picture');
      } else if (c.kind === 'set') {
        var set = el('div', 'target__set');
        for (var i = 0; i < c.n; i++) {
          var s = el('span');
          s.innerHTML = w.ART.svg(c.sym);
          s.setAttribute('aria-hidden', 'true');
          set.appendChild(s);
        }
        b.appendChild(set);
        b.setAttribute('aria-label', c.n + ' objects');
      } else if (c.kind === 'aac') {
        var ap = el('div', 'target__pic');
        ap.innerHTML = w.ART.svg(c.sym);
        b.appendChild(ap);
        b.appendChild(el('div', 'target__label', c.label));
        b.setAttribute('aria-label', c.label);
      }

      b.addEventListener('click', function () { choose(c, b); });
      box.appendChild(b);
    });
    return box;
  }

  /* ====================================================================
     Responding
     ==================================================================== */
  function choose(choice, node) {
    if (!session || session.answered) return;

    /* AAC tiles always speak, whatever else happens */
    if (choice.kind === 'aac' && S) {
      S.say(choice.label);
      session.aacWords.push(choice.label);
      paintAacStrip();
    }

    if (session.mode === 'probe') {
      return probeAnswer(String(choice.id) === String(session.trial.correctId), node);
    }

    /* number ordering is judged slot by slot */
    if (session.trial.order) return chooseOrdered(choice, node);

    var right = String(choice.id) === String(session.trial.correctId);
    if (right) return accept(node);
    return redirect(node);
  }

  function chooseOrdered(choice, node) {
    var t = session.trial;
    var expected = t.order[session.slotIndex];
    if (String(choice.id) !== String(expected)) return redirect(node, true);

    var slot = session.slots[session.slotIndex];
    slot.textContent = String(choice.id);
    slot.setAttribute('data-filled', 'true');
    slot.removeAttribute('data-next');
    node.disabled = true;
    node.setAttribute('data-state', 'right');
    if (S) { S.tap(); if (session.settings.audio) S.say(String(choice.id), { rate: 1 }); }

    session.slotIndex++;
    if (session.slots[session.slotIndex]) {
      session.slots[session.slotIndex].setAttribute('data-next', 'true');
      return;
    }
    accept(null);
  }

  /* ---- probe response: recorded, never corrected, never rewarded ---- */
  function probeAnswer(right, node) {
    session.answered = true;
    clearTimers();
    stopScanning();

    var pr = session.probe;
    pr.blockCount++;
    pr.used++;
    if (right) pr.blockCorrect++;
    pr.items.push({ level: pr.level, item: String(session.trial.correctId), correct: right });

    if (node) node.setAttribute('data-state', right ? 'right' : 'wrong');

    /* Neutral acknowledgement only. A child being assessed should not be able
       to read the result off the adult's face, or off the app's. */
    if (S) {
      S.tap();
      if (session.settings.audio) later(function () { S.say(right ? 'Thank you.' : 'Okay. Next one.'); }, 200);
    }
    session.index++;
    later(stepProbe, 750);
  }

  function stepProbe() {
    var pr = session.probe;

    if (pr.blockCount >= pr.blockSize) {
      pr.blocks.push({ level: pr.level, correct: pr.blockCorrect, of: pr.blockSize });
      var passed = pr.blockCorrect >= pr.passMark;
      if (passed) pr.ceiling = pr.level;

      pr.blockCount = 0;
      pr.blockCorrect = 0;

      /* stop at the first level they cannot hold, at the top of the ladder,
         or when the probe has simply gone on long enough */
      if (!passed || pr.level >= pr.top || pr.used >= pr.maxTrials) return finishProbe();
      pr.level++;
    }
    drawDots();
    nextTrial();
  }

  function finishProbe() {
    clearTimers();
    stopScanning();
    var pr = session.probe;
    var result = {
      skillId: session.skill.id,
      ceiling: pr.ceiling,                    // 0 = did not yet hold level 1
      top: pr.top,
      blocks: pr.blocks,
      items: pr.items,
      trials: pr.used,
      correct: pr.items.filter(function (i) { return i.correct; }).length,
      at: Date.now(),
      durationMs: Date.now() - session.startedAt
    };
    var cb = session.cb;
    session = null;
    if (cb.onDone) cb.onDone(result);
  }

  /* correct */
  function accept(node) {
    session.answered = true;
    clearTimers();
    stopScanning();
    if (node) node.setAttribute('data-state', 'right');

    var row = record(true);

    if (S) {
      S.correct();
      if (session.settings.audio) later(function () { S.say(S.praise()); }, 220);
    }

    /* A star is earned by meeting what the level asks — otherwise a child on
       a guided level would never earn one, and the token board would be
       decoration rather than reinforcement. */
    if (row.atLevel) {
      session.tokens++;
      drawTokens();
    }

    var goal = session.settings.tokenGoal || 5;
    if (session.tokens >= goal) {
      showFeedback(session.settings.reinforcer || 'balloon', 'You earned it!');
      if (S) S.celebrate();
      w.CONFETTI && w.CONFETTI.burst();
      session.tokens = 0;
      later(function () { drawTokens(); hideFeedback(); advance(); }, 2100);
    } else {
      showFeedback('token', S ? S.praise() : 'Yes!');
      later(function () { hideFeedback(); advance(); }, 1000);
    }
  }

  /* wrong — never a failure, just a smaller field and another go */
  function redirect(node, keepTrial) {
    session.attempts++;
    if (node) {
      node.setAttribute('data-state', 'wrong');
      node.disabled = true;
    }
    if (S) {
      S.tryAgain();
      if (session.settings.audio) S.say(S.encourage());
    }

    /* escalate one step up the prompt hierarchy */
    var idx = PROMPT_ORDER.indexOf(session.promptShown);
    applyPrompt(PROMPT_ORDER[Math.min(PROMPT_ORDER.length - 1, idx + 1)]);

    /* after two errors, take the field down to the answer plus one */
    if (session.attempts >= 2 && !keepTrial) {
      var targets = Array.prototype.slice.call(session.stage.querySelectorAll('.target'));
      var live = targets.filter(function (t) { return !t.disabled; });
      for (var i = 0; i < live.length && live.length - i > 2; i++) {
        if (live[i].getAttribute('data-choice') !== String(session.trial.correctId)) {
          live[i].setAttribute('data-state', 'wrong');
          live[i].disabled = true;
        }
      }
      applyPrompt('full');
    }
  }

  function advance() {
    session.index++;
    if (session.index >= session.total) return finish();
    nextTrial();
  }

  /* Two different questions get asked of every response:
       "was it fully independent?"  — the clinical number, reported as-is
       "did it meet what this level asks?" — the teaching number, which is what
         advancement is judged on. At a guided level the prompt is part of
         the level, so requiring zero prompts there would trap the child at
         level 1 forever. Meeting the level means: correct, first attempt, and
         needing no more help than the level already provides. */
  function record(correct) {
    /* The bar for "met the level" is whatever help this trial was *scheduled*
       to get. If the session had already faded the prompt away and the child
       then needed it back, that is not meeting the level. */
    var baseline = (session.step && session.step.prompt) || session.lv.prompt;
    var withinLevel = PROMPT_ORDER.indexOf(session.promptShown) <= PROMPT_ORDER.indexOf(baseline);
    var phase = session.step ? session.step.phase : 'teach';
    var row = {
      at: Date.now(),
      skill: session.skill.id,
      level: session.level,
      phase: phase,
      correct: !!correct,
      prompt: session.promptShown,
      baseline: baseline,
      atLevel: !!correct && session.attempts === 0 && withinLevel,
      attempts: session.attempts + 1,
      latencyMs: Date.now() - session.trialStart,
      item: String(session.trial.correctId)
    };
    session.rows.push(row);
    STORE.logTrial(session.profile, row);
    return row;
  }

  function takeBreak() {
    clearTimers();
    stopScanning();
    /* Requesting a break is a taught replacement behaviour, so it is data:
       the weekly review shortens sessions when this starts climbing. */
    STORE.logTrial(session.profile, { at: Date.now(), skill: session.skill.id, type: 'break' });
    if (S) { S.stop(); if (session.settings.audio) S.say('Good asking. Take a break.'); }
    showFeedback('pause', 'Break time — tap when you are ready');
    var overlay = d.getElementById('feedback');
    function resume() {
      overlay.removeEventListener('click', resume);
      hideFeedback();
      speakSD();
      armPrompt();
      if (session.settings.switchAccess) startScanning();
    }
    overlay.addEventListener('click', resume);
  }

  /* ====================================================================
     Finish
     ==================================================================== */
  function finish() {
    if (session && session.mode === 'probe') return finishProbe();
    clearTimers();
    stopCatch();
    stopScanning();
    var score = E.scoreSession(session.rows);
    score.level = session.level;
    score.at = Date.now();
    score.skill = session.skill.id;
    score.durationMs = Date.now() - session.startedAt;

    session.rec.sessions.push(score);
    session.rec.lastPlayed = Date.now();

    var verdict = E.evaluate(session.skill, session.rec);
    session.rec.level = verdict.level;
    STORE.commit();

    if (S) S.celebrate();
    w.CONFETTI && w.CONFETTI.burst(2200);

    if (session.cb.onDone) session.cb.onDone({ score: score, verdict: verdict, skill: session.skill });
    session = null;
  }

  /* ====================================================================
     Feedback overlay
     ==================================================================== */
  function showFeedback(mark, text) {
    var box = d.getElementById('feedback');
    box.innerHTML = '<div class="feedback__inner"><div class="feedback__mark" aria-hidden="true">' + w.ART.svg(mark) +
      '</div><div class="feedback__text">' + text + '</div></div>';
    box.classList.add('is-on');
  }
  function hideFeedback() {
    var box = d.getElementById('feedback');
    box.classList.remove('is-on');
    box.innerHTML = '';
  }

  function paintAacStrip() {
    var strip = session.aacStrip;
    if (!strip) return;
    strip.innerHTML = '';
    if (!session.aacWords.length) { strip.appendChild(el('span', 'aac-strip__empty', 'Your message appears here')); return; }
    session.aacWords.forEach(function (word) { strip.appendChild(el('span', 'aac-word', word)); });
  }

  /* ====================================================================
     Switch scanning — genuine single-switch access
     ==================================================================== */
  var scanTimer = null, scanIdx = -1, scanNodes = [];

  function startScanning() {
    stopScanning();
    scanNodes = Array.prototype.slice.call(session.stage.querySelectorAll('.target:not(:disabled)'));
    if (!scanNodes.length) return;
    scanIdx = -1;
    var speed = (session.settings.scanSpeedSec || 1.6) * 1000;
    scanTimer = setInterval(step, speed);
    timers.push(scanTimer);
    step();
    d.addEventListener('keydown', scanKey);
  }

  function step() {
    if (!scanNodes.length) return;
    if (scanNodes[scanIdx]) scanNodes[scanIdx].removeAttribute('data-scan');
    scanIdx = (scanIdx + 1) % scanNodes.length;
    var node = scanNodes[scanIdx];
    node.setAttribute('data-scan', 'true');
    if (S && session.settings.audio) {
      var label = node.getAttribute('aria-label');
      if (label) S.say(label, { rate: 1.05 });
    }
  }

  function scanKey(ev) {
    if (ev.key !== ' ' && ev.key !== 'Enter') return;
    if (!scanNodes[scanIdx]) return;
    ev.preventDefault();
    scanNodes[scanIdx].click();
  }

  function stopScanning() {
    if (scanTimer) clearInterval(scanTimer);
    scanTimer = null;
    d.removeEventListener('keydown', scanKey);
    scanNodes.forEach(function (n) { n.removeAttribute('data-scan'); });
    scanNodes = [];
  }

  /* Read-only view of the trial in progress. Used by the automated tests and
     by anyone debugging a session in the field. */
  function current() {
    if (!session) return null;
    return {
      skill: session.skill.id,
      level: session.level,
      index: session.index,
      total: session.total,
      correctId: session.trial ? session.trial.correctId : null,
      prompt: session.promptShown,
      tokens: session.tokens,
      focusItems: session.focusItems || null,
      targeted: session.trial ? !!session.trial.targeted : false
    };
  }

  w.PLAY = {
    start: start, stop: stop, current: current,
    /* test hook: drive the falling field without the browser's frame clock */
    stepFall: function (dt) { if (FALL) stepFall(dt); },
    fallState: function () {
      if (!FALL) return null;
      return {
        items: FALL.items.map(function (i) { return { y: Math.round(i.y), isTarget: i.isTarget, held: !!i.held }; }),
        height: FALL.field.clientHeight
      };
    }
  };
})(window, document);
