/* ==========================================================================
   SmartTeach — application shell (the child's side)
   Learner picker · skill map driven by this week's plan · play · summary
   ========================================================================== */
(function (w, d) {
  'use strict';

  var C = w.CURRICULUM, STORE = w.STORE, PLAY = w.PLAY, S = w.SOUND, P = w.PLANNER;

  var AVATARS = ['fox', 'panda', 'koala', 'lion', 'penguin', 'turtle', 'owl', 'bee', 'dino', 'octopus', 'star', 'rocket'];

  function $(sel) { return d.querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(d.querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------------- screens ---------------- */
  function show(name) {
    $$('.screen').forEach(function (s) { s.classList.toggle('is-active', s.getAttribute('data-screen') === name); });
    w.scrollTo(0, 0);
    d.body.setAttribute('data-active-screen', name);  // NB: not data-screen — the sections use that
    /* the grown-up nav bar belongs to the grown-up area only */
    var bar = $('#navbar');
    if (bar && name !== 'grown') bar.hidden = true;
  }

  /* ---------------- settings applied to the document ---------------- */
  function applySettings() {
    var p = STORE.active();
    if (!p) return;
    d.body.setAttribute('data-reduce-motion', String(!!p.settings.reduceMotion));
    d.body.setAttribute('data-big-targets', String(!!p.settings.bigTargets));
    if (S) { S.setEnabled(!!p.settings.audio); S.setVoice(p.settings.voiceURI); }
  }

  /* ====================================================================
     Weekly plan — generated automatically, never asked for
     ==================================================================== */
  function ensurePlan(p) {
    if (!p) return null;
    var existing = P.activePlan(p);
    if (existing) return existing;
    /* No plan for this week yet: review last week and write one. With no
       history at all this still produces a sensible "introduce these" plan. */
    var out = P.review(p, Date.now() - 7 * 86400000);
    return out.plan;
  }

  /* ====================================================================
     Welcome / learner picker
     ==================================================================== */
  function renderWelcome() {
    var host = $('[data-screen="welcome"]');
    host.innerHTML = '';
    var box = el('div', 'welcome');
    var inner = el('div', 'welcome__inner');

    inner.appendChild(logoBlock());
    inner.appendChild(el('h1', null, 'Who is learning today?'));

    var grid = el('div', 'learner-grid');
    STORE.profiles().forEach(function (p) {
      var card = el('button', 'learner-card');
      card.type = 'button';
      var faceEl = el('div', 'learner-card__face');
      faceEl.innerHTML = w.ART.svg(p.avatar);
      card.appendChild(faceEl);
      card.appendChild(el('div', 'learner-card__name', p.name));
      var skills = Object.keys(p.skills || {}).length;
      card.appendChild(el('div', 'learner-card__meta', skills ? skills + ' skill' + (skills === 1 ? '' : 's') + ' started' : 'Ready to begin'));
      card.addEventListener('click', function () {
        STORE.setActive(p.id);
        applySettings();
        ensurePlan(STORE.active());
        renderMap();
        show('map');
      });
      grid.appendChild(card);
    });

    var add = el('button', 'learner-card learner-card--new');
    add.type = 'button';
    var plus = el('div', 'learner-card__face');
    plus.innerHTML = '<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 26v48M26 50h48" stroke="#9DB3C0" stroke-width="9" stroke-linecap="round"/></svg>';
    add.appendChild(plus);
    add.appendChild(el('div', 'learner-card__name', 'Add a learner'));
    add.addEventListener('click', openNewLearner);
    grid.appendChild(add);

    inner.appendChild(grid);

    if (!STORE.profiles().length) {
      inner.appendChild(el('p', 'lede', 'Everything is saved on this device only. Nothing about a child leaves this tablet unless you export it yourself.'));
    }

    box.appendChild(inner);
    host.appendChild(box);
  }

  function logoBlock() {
    var box = el('div');
    box.innerHTML =
      '<svg width="76" height="76" viewBox="0 0 40 40" aria-hidden="true" style="margin:0 auto 1rem;display:block">' +
      '<rect width="40" height="40" rx="11" fill="#2E5266"/>' +
      '<rect x="7" y="7" width="11" height="9" rx="2.5" fill="#5C8570"/>' +
      '<rect x="22" y="7" width="11" height="9" rx="2.5" fill="#E8A33D"/>' +
      '<rect x="7" y="19" width="11" height="9" rx="2.5" fill="#7A6696"/>' +
      '<rect x="21" y="19" width="12" height="9" rx="2.5" fill="#F4EFE6"/>' +
      '<path d="M24 28 L24 33 L29 28 Z" fill="#F4EFE6"/></svg>';
    return box;
  }

  function openNewLearner() {
    var chosen = AVATARS[0];
    var body = el('div');
    body.appendChild(el('h2', null, 'Add a learner'));

    var nameField = el('div', 'field');
    nameField.innerHTML = '<label for="new-name">First name or initials</label>';
    var input = el('input');
    input.id = 'new-name';
    input.type = 'text';
    input.maxLength = 24;
    input.placeholder = 'e.g. J.';
    nameField.appendChild(input);
    nameField.appendChild(el('span', 'muted', 'Use a first name or initials only — there is no reason for this device to hold a full name.'));
    body.appendChild(nameField);

    body.appendChild(el('p', 'muted', 'Pick a picture'));
    var picker = el('div', 'avatar-picker');
    AVATARS.forEach(function (a, i) {
      var b = el('button');
      b.innerHTML = w.ART.svg(a);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(i === 0));
      b.setAttribute('aria-label', 'Picture: ' + a);
      b.addEventListener('click', function () {
        chosen = a;
        Array.prototype.forEach.call(picker.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      });
      picker.appendChild(b);
    });
    body.appendChild(picker);

    var row = el('div', 'btn-row btn-row--center');
    row.style.marginTop = '1.4rem';
    var save = el('button', 'btn btn--primary', 'Add learner');
    save.type = 'button';
    save.addEventListener('click', function () {
      var name = input.value.trim() || 'Learner';
      var p = STORE.newProfile(name, chosen);
      closeModal();
      applySettings();
      ensurePlan(p);
      renderMap();
      show('map');
      renderLearnerChip();
    });
    var cancel = el('button', 'btn btn--ghost', 'Cancel');
    cancel.type = 'button';
    cancel.addEventListener('click', closeModal);
    row.appendChild(save); row.appendChild(cancel);
    body.appendChild(row);

    openModal(body);
    setTimeout(function () { input.focus(); }, 60);
  }

  /* ====================================================================
     Skill map
     ==================================================================== */
  function renderMap() {
    var p = STORE.active();
    if (!p) { renderWelcome(); show('welcome'); return; }
    renderLearnerChip();

    var host = $('[data-screen="map"]');
    host.innerHTML = '';
    var wrapEl = el('div', 'wrap pad');

    var plan = ensurePlan(p);

    /* --- this week's plan, in the child's own map --- */
    if (plan) {
      var banner = el('div', 'card card--pad');
      banner.style.marginBottom = '2rem';
      var head = el('div');
      head.style.display = 'flex';
      head.style.flexWrap = 'wrap';
      head.style.gap = '.8rem';
      head.style.alignItems = 'baseline';
      head.style.justifyContent = 'space-between';
      var h = el('div');
      h.appendChild(el('span', 'eyebrow', plan.label));
      h.appendChild(el('h2', null, plan.headline));
      head.appendChild(h);
      var reportBtn = el('button', 'btn btn--ghost', 'Read the weekly report');
      reportBtn.type = 'button';
      reportBtn.addEventListener('click', function () { w.GROWNUP.open('report'); });
      head.appendChild(reportBtn);
      banner.appendChild(head);

      if (plan.focus.length) {
        var list = el('div', 'grid grid-3');
        list.style.marginTop = '1rem';
        plan.focus.slice(0, 3).forEach(function (f, i) {
          var skill = C.skill(f.skillId);
          var card = el('button', 'card goal-card strand-' + skill.strand);
          card.type = 'button';
          card.style.textAlign = 'left';
          card.style.cursor = 'pointer';
          card.innerHTML =
            '<span class="chip">Focus ' + (i + 1) + '</span>' +
            '<h4 style="margin:.5rem 0 .2rem;font-family:var(--font-display);font-size:1.1rem">' + esc(skill.name) + '</h4>' +
            '<p class="muted" style="margin:0">' + esc(f.action) + '</p>';
          card.addEventListener('click', function () { startSkill(f.skillId); });
          list.appendChild(card);
        });
        banner.appendChild(list);
      }
      wrapEl.appendChild(banner);
    }

    /* --- the full map --- */
    C.STRANDS.forEach(function (strand) {
      var box = el('section', 'strand strand-' + strand.id);
      var head = el('div', 'strand__head');
      var icon = el('div', 'strand__icon');
      icon.innerHTML = w.ART.svg(strand.icon);
      icon.setAttribute('aria-hidden', 'true');
      head.appendChild(icon);
      var txt = el('div');
      txt.appendChild(el('h2', 'strand__title', strand.name));
      txt.appendChild(el('p', 'strand__blurb', strand.blurb));
      var skills = C.skillsIn(strand.id);
      var done = 0, total = 0;
      skills.forEach(function (sk) {
        var rec = p.skills[sk.id] || { level: 1 };
        total += sk.levels.length;
        done += Math.max(0, rec.level - 1) + (isMastered(p, sk) ? 1 : 0);
      });
      txt.appendChild(el('p', 'muted', done + ' of ' + total + ' steps done'));
      head.appendChild(txt);
      box.appendChild(head);

      var row = el('div', 'skill-row');
      skills.forEach(function (sk) { row.appendChild(skillNode(p, sk)); });
      box.appendChild(row);

      /* the shelf the cards stand on */
      var shelf = el('div', 'strand__shelf');
      shelf.setAttribute('aria-hidden', 'true');
      box.appendChild(shelf);

      wrapEl.appendChild(box);
    });

    host.appendChild(wrapEl);
  }

  function isMastered(p, skill) {
    var rec = p.skills[skill.id];
    if (!rec || rec.level < skill.levels.length) return false;
    var last = (rec.sessions || []).slice(-2);
    return last.length === 2 && last.every(function (s) { return s.independence >= 0.85 && s.level === skill.levels.length; });
  }

  /* ---------------- module previews ----------------
     Each card on the map shows a miniature of the real activity instead of an
     icon, so a child who cannot read the name still recognises the game they
     did yesterday. Built from the same pieces the activity itself uses. */
  var SWATCH = { red: '#D33F3F', blue: '#2F6FBF', yellow: '#E8B93D', green: '#3E8E5A', purple: '#7A5AA8', orange: '#DE7B32' };

  function tile(inner, on, wide) {
    return '<span class="preview__tile' + (wide ? ' preview__tile--wide' : '') + '"' +
      (on ? ' data-on="true"' : '') + '>' + inner + '</span>';
  }
  function swatch(c) { return '<span class="preview__swatch" style="background:' + SWATCH[c] + '"></span>'; }
  function glyph(t) { return '<span class="preview__glyph">' + t + '</span>'; }
  function word(t) { return '<span class="preview__word">' + t + '</span>'; }
  function art(k) { return w.ART.svg(k); }
  function row(html) { return '<span class="preview__row">' + html + '</span>'; }
  function ask(t) { return '<span class="preview__ask">' + t + '</span>'; }
  function stack(html) { return '<span class="preview__stack">' + html + '</span>'; }

  var PREVIEW = {
    'color-match':     function () { return stack(ask('match it') + row(tile(swatch('blue')) + tile(swatch('red')) + tile(swatch('blue'), true))); },
    'color-receptive': function () { return stack(ask('“touch red”') + row(tile(swatch('green')) + tile(swatch('red'), true) + tile(swatch('yellow')))); },
    'color-pattern':   function () { return stack(ask('what comes next?') + row(tile(swatch('red')) + tile(swatch('blue')) + tile(swatch('red')) + tile(glyph('?'), true))); },
    'count-objects':   function () { return stack(row(tile(art('apple')) + tile(art('apple')) + tile(art('apple'))) + row(tile(glyph('2')) + tile(glyph('3'), true))); },
    'numeral-id':      function () { return stack(ask('“find the 4”') + row(tile(glyph('7')) + tile(glyph('4'), true) + tile(glyph('2')))); },
    'quantity-match':  function () { return stack(row(tile(glyph('3'))) + row(tile(art('star') + art('star')) + tile(art('star') + art('star') + art('star')), true)); },
    'number-order':    function () { return stack(ask('smallest first') + row(tile(glyph('1')) + tile(glyph('2')) + tile(glyph('?'), true) + tile(glyph('4')))); },
    'add-within-5':    function () { return stack(row(tile(art('cookie')) + glyph('+') + tile(art('cookie')) + glyph('=') + tile(glyph('2'), true))); },
    'letter-id':       function () { return stack(ask('“find the B”') + row(tile(glyph('D')) + tile(glyph('B'), true) + tile(glyph('P')))); },
    'initial-sound':   function () { return stack(row(tile(art('cat'))) + row(tile(glyph('S')) + tile(glyph('C'), true) + tile(glyph('M')))); },
    'sight-words':     function () { return stack(ask('read it') + row(tile(word('the'), true, true) + tile(word('and'), false, true))); },
    'word-picture':    function () { return stack(row(tile(word('cat'), false, true)) + row(tile(art('dog')) + tile(art('cat'), true))); },
    'aac-request':     function () { return stack(ask('ask for it') + row(tile(art('drop')) + tile(art('pretzel'), true) + tile(art('teddy')))); },
    /* the catching games show the drop, so a child can tell them apart from
       the still ones at a glance */
    'catch-colors':    function () { return fallPreview('“catch red”', [swatch('blue'), swatch('red'), swatch('green')], 1); },
    'catch-numbers':   function () { return fallPreview('“catch the 6”', [glyph('9'), glyph('6'), glyph('2')], 1); },
    'catch-letters':   function () { return fallPreview('“catch the B”', [glyph('D'), glyph('B'), glyph('P')], 1); }
  };

  /* three tiles at staggered heights with a shelf underneath */
  function fallPreview(label, inners, targetIdx) {
    var drops = ['preview__drop--a', 'preview__drop--b', 'preview__drop--c'];
    var cells = inners.map(function (inner, i) {
      return '<span class="preview__drop ' + drops[i] + '"' +
             (i === targetIdx ? ' data-on="true"' : '') + '>' + inner + '</span>';
    }).join('');
    return '<span class="preview__fall">' + ask(label) +
           '<span class="preview__fallbox">' + cells + '<i class="preview__shelf"></i></span></span>';
  }

  function previewFor(skill) {
    var box = el('div', 'preview');
    box.setAttribute('aria-hidden', 'true');
    var fn = PREVIEW[skill.id];
    box.innerHTML = fn ? fn() : art('book');
    return box;
  }

  function skillNode(p, skill) {
    var rec = p.skills[skill.id] || { level: 1, sessions: [] };
    var mastered = isMastered(p, skill);

    var node = el('button', 'skill-node strand-' + skill.strand);
    node.type = 'button';
    node.setAttribute('data-mastered', String(mastered));

    node.appendChild(previewFor(skill));
    node.appendChild(el('div', 'skill-node__name', skill.name));
    node.appendChild(el('div', 'skill-node__lvl',
      mastered ? 'Finished every step' : 'Step ' + rec.level + ' of ' + skill.levels.length + ' · ' + E_levelName(skill, rec.level)));

    /* one notch per level, filled up to where the child has got */
    var notches = el('div', 'notches');
    notches.setAttribute('aria-hidden', 'true');
    for (var i = 1; i <= skill.levels.length; i++) {
      var n = el('i');
      if (mastered || i < rec.level) n.setAttribute('data-on', 'true');
      notches.appendChild(n);
    }
    node.appendChild(notches);

    if (mastered) node.appendChild(el('span', 'skill-node__flag', 'Finished'));

    var planEntry = P.planFor(p, skill.id);
    if (planEntry && planEntry.focusItems && planEntry.focusItems.length) {
      node.appendChild(el('span', 'skill-node__target', 'This week'));
    }

    node.setAttribute('aria-label', skill.name + ', step ' + rec.level + ' of ' + skill.levels.length + (mastered ? ', finished' : ''));
    node.addEventListener('click', function () { startSkill(skill.id); });
    return node;
  }

  function E_levelName(skill, n) {
    var lv = w.ENGINE.levelOf(skill, n);
    return lv ? lv.name : '';
  }

  /* ====================================================================
     Play
     ==================================================================== */
  function startSkill(skillId) {
    var host = $('[data-screen="play"]');
    host.innerHTML = '';
    show('play');
    PLAY.start(skillId, host, {
      onExit: function () { renderMap(); show('map'); },
      onDone: function (result) { renderSummary(result); show('summary'); }
    });
  }

  /* ====================================================================
     Session summary
     ==================================================================== */
  function renderSummary(result) {
    var host = $('[data-screen="summary"]');
    var score = result.score, verdict = result.verdict, skill = result.skill;
    host.innerHTML = '';

    var box = el('div', 'summary');
    var inner = el('div', 'summary__inner');

    var medal = score.mastery >= 0.8 ? 'token' : (score.accuracy >= 0.6 ? 'star' : 'balloon');
    var medalEl = el('div', 'summary__medal');
    medalEl.innerHTML = w.ART.svg(medal);
    inner.appendChild(medalEl);
    inner.appendChild(el('h1', null, 'Great working!'));
    inner.appendChild(el('p', 'lede', skill.name + ' — ' + score.trials + ' questions finished.'));

    var stats = el('div', 'stat-row');
    [
      { v: score.correct + '/' + score.trials, l: 'Correct' },
      { v: P.pct(score.mastery) + '%', l: 'First try' },
      { v: 'Level ' + verdict.level, l: 'Next level' },
      { v: Math.max(1, Math.round(score.durationMs / 60000)) + ' min', l: 'Time' }
    ].forEach(function (s) {
      var c = el('div', 'stat');
      c.appendChild(el('b', null, s.v));
      c.appendChild(el('span', null, s.l));
      stats.appendChild(c);
    });
    inner.appendChild(stats);

    if (score.stretch && score.stretch.trials) {
      var st = el('div', 'level-change');
      st.setAttribute('data-change', score.stretch.cleared ? 'up' : 'same');
      st.textContent = score.stretch.cleared
        ? 'You also got ' + score.stretch.trials + ' harder stretch question' + (score.stretch.trials === 1 ? '' : 's') + ' right. Those are from the next level up.'
        : 'You tried ' + score.stretch.trials + ' harder stretch question' + (score.stretch.trials === 1 ? '' : 's') + ' from the next level — ' + score.stretch.correct + ' right. They never count against you.';
      inner.appendChild(st);
    }

    var change = el('div', 'level-change');
    change.setAttribute('data-change', verdict.change);
    change.textContent = (verdict.change === 'up' ? '⬆️ ' : verdict.change === 'down' ? '↩️ ' : '➡️ ') + verdict.reason;
    inner.appendChild(change);

    /* What now? A parent should never have to guess whether that was enough
       for today, so the screen says it outright. */
    var next = whatsNext(STORE.active(), skill);
    var nextBox = el('div', 'next-up');
    nextBox.setAttribute('data-state', next.done ? 'done' : 'more');
    nextBox.appendChild(el('b', null, next.title));
    nextBox.appendChild(el('p', null, next.detail));
    inner.appendChild(nextBox);

    var row = el('div', 'btn-row btn-row--center');
    if (next.done) {
      var finish = el('button', 'btn btn--accent btn--lg', 'Finish for today');
      finish.type = 'button';
      finish.addEventListener('click', function () { renderMap(); show('map'); });
      row.appendChild(finish);
      var oneMore = el('button', 'btn btn--ghost btn--lg', 'One more anyway');
      oneMore.type = 'button';
      oneMore.addEventListener('click', function () { startSkill(next.skillId || skill.id); });
      row.appendChild(oneMore);
    } else {
      var go = el('button', 'btn btn--accent btn--lg', next.skillId && next.skillId !== skill.id
        ? 'Next: ' + C.skill(next.skillId).name
        : 'Play ' + skill.name + ' again');
      go.type = 'button';
      go.addEventListener('click', function () { startSkill(next.skillId || skill.id); });
      row.appendChild(go);
      var map = el('button', 'btn btn--ghost btn--lg', 'Choose something else');
      map.type = 'button';
      map.addEventListener('click', function () { renderMap(); show('map'); });
      row.appendChild(map);
    }
    inner.appendChild(row);

    box.appendChild(inner);
    host.appendChild(box);
  }

  /* ------------------------------------------------------------------
     "Is that enough for today?"
     Counts today's finished sessions against the daily target and then says,
     in a sentence, either what to do next or that they are done. Three short
     sessions a day beats one long one, and a parent needs telling when to
     stop as much as when to carry on.
     ------------------------------------------------------------------ */
  function sessionsToday(p) {
    var start = new Date();
    start.setHours(0, 0, 0, 0);
    var n = 0;
    Object.keys(p.skills || {}).forEach(function (id) {
      (p.skills[id].sessions || []).forEach(function (s) { if (s.at >= start.getTime()) n++; });
    });
    return n;
  }

  function whatsNext(p, justPlayed) {
    var target = p.settings.sessionsPerDay || 3;
    var done = sessionsToday(p);
    var plan = P.activePlan(p);
    var focus = plan ? plan.focus : [];

    /* the next thing on the plan that has not just been played */
    var pick = null;
    for (var i = 0; i < focus.length; i++) {
      if (focus[i].skillId !== justPlayed.id) { pick = focus[i]; break; }
    }

    if (done >= target) {
      return {
        done: true,
        skillId: pick ? pick.skillId : null,
        title: 'That is everything for today',
        detail: done + ' session' + (done === 1 ? '' : 's') + ' finished — that is the daily target. ' +
                'Come back tomorrow. Little and often is what makes this stick, and stopping while it is still going ' +
                'well is how you keep ' + p.name + ' willing to start again.'
      };
    }

    var left = target - done;
    return {
      done: false,
      skillId: pick ? pick.skillId : justPlayed.id,
      title: left === 1 ? 'One more to finish today' : left + ' more to finish today',
      detail: pick
        ? 'Next on this week’s plan: ' + C.skill(pick.skillId).name + '. ' + pick.action
        : 'Keep going with ' + justPlayed.name + ', or pick anything from the map.'
    };
  }

  /* ====================================================================
     Top bar
     ==================================================================== */
  function renderLearnerChip() {
    var p = STORE.active();
    var chip = $('#learner-chip');
    if (!chip) return;
    if (!p) { chip.style.display = 'none'; return; }
    chip.style.display = '';
    chip.innerHTML = '<span class="learner-chip__face" aria-hidden="true">' + w.ART.svg(p.avatar) + '</span>' +
                     '<span>' + esc(p.name) + '</span>';
    chip.setAttribute('aria-label', 'Learner: ' + p.name + '. Change learner.');
  }

  /* ====================================================================
     The adult gate
     Everything that leads out of the child's activities goes through here:
     the reports, the settings, and switching to a different learner. A child
     with attention difficulties will tap every corner of a screen, and
     landing in another child's record or in the settings is worse than
     annoying — so the way out is behind a code.
     ==================================================================== */
  var adultUnlocked = false;

  function requireAdult(onOk, title) {
    if (adultUnlocked) { onOk(); return; }
    if (STORE.hasPin()) return pinGate(onOk, title);
    return sumGate(onOk, title);
  }

  function gateShell(titleText, promptText) {
    var body = el('div');
    body.appendChild(el('h2', null, titleText || 'Grown-ups only'));
    body.appendChild(el('p', 'muted', promptText));
    var display = el('div', 'gate-display');
    display.setAttribute('aria-live', 'polite');
    body.appendChild(display);
    return { body: body, display: display };
  }

  function keypad(onDigit, onBack, onEnter) {
    var pad = el('div', 'keypad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '✓'].forEach(function (k) {
      var b = el('button', null, k);
      b.type = 'button';
      b.setAttribute('aria-label', k === '←' ? 'Delete' : (k === '✓' ? 'Confirm' : k));
      b.addEventListener('click', function () {
        if (k === '←') onBack();
        else if (k === '✓') onEnter();
        else onDigit(k);
      });
      pad.appendChild(b);
    });
    return pad;
  }

  function pinGate(onOk, title) {
    var entered = '';
    var g = gateShell(title, 'Enter the parent code.');
    var repaint = function () { g.display.textContent = entered.replace(/./g, '•'); };

    g.body.appendChild(keypad(
      function (k) { if (entered.length < 8) { entered += k; repaint(); if (entered.length >= 4 && STORE.checkPin(entered)) { adultUnlocked = true; closeModal(); onOk(); } } },
      function () { entered = entered.slice(0, -1); g.display.removeAttribute('data-bad'); repaint(); },
      function () {
        if (STORE.checkPin(entered)) { adultUnlocked = true; closeModal(); onOk(); return; }
        entered = '';
        repaint();
        g.display.setAttribute('data-bad', 'true');
        g.display.textContent = 'Try again';
      }
    ));
    g.body.appendChild(cancelRow());
    openModal(g.body);
  }

  function sumGate(onOk, title) {
    var a = 3 + Math.floor(Math.random() * 7);
    var b = 4 + Math.floor(Math.random() * 6);
    var answer = String(a * b);
    var entered = '';
    var g = gateShell(title, 'What is ' + a + ' × ' + b + '?');
    var repaint = function () { g.display.textContent = entered; };

    g.body.appendChild(keypad(
      function (k) { if (entered.length < 4) { entered += k; g.display.removeAttribute('data-bad'); repaint(); } },
      function () { entered = entered.slice(0, -1); repaint(); },
      function () {
        if (entered === answer) { adultUnlocked = true; closeModal(); onOk(); return; }
        entered = '';
        repaint();
        g.display.setAttribute('data-bad', 'true');
        g.display.textContent = 'Try again';
      }
    ));
    var hint = el('p', 'muted');
    hint.style.marginTop = '1rem';
    hint.textContent = 'Tip: set a four-digit parent code in Settings and this becomes a code instead of a sum.';
    g.body.appendChild(hint);
    g.body.appendChild(cancelRow());
    openModal(g.body);
  }

  function cancelRow() {
    var cancel = el('button', 'btn btn--ghost', 'Cancel');
    cancel.type = 'button';
    cancel.style.marginTop = '1rem';
    cancel.style.width = '100%';
    cancel.addEventListener('click', closeModal);
    return cancel;
  }

  function lockAdult() { adultUnlocked = false; }

  /* ---- child lock: hide the exits entirely ---- */
  function applyChildLock() {
    var on = STORE.childLock();
    d.body.setAttribute('data-child-lock', String(on));
    var chip = $('#learner-chip');
    var grown = $('#grown-btn');
    if (chip) chip.hidden = on;
    if (grown) grown.hidden = on;
    var hint = $('#lock-hint');
    if (hint) hint.hidden = !on;
  }

  /* Press and hold the logo for two and a half seconds to get out. Long
     enough that random tapping never finds it. */
  function armLongPress() {
    var brand = $('#home-btn');
    if (!brand) return;
    var timer = null, held = false;

    function begin(ev) {
      if (!STORE.childLock()) return;
      ev.preventDefault();
      held = false;
      brand.setAttribute('data-holding', 'true');
      timer = w.setTimeout(function () {
        held = true;
        brand.removeAttribute('data-holding');
        requireAdult(function () { w.GROWNUP.open(); }, 'Unlock');
      }, 2500);
    }
    function end() {
      brand.removeAttribute('data-holding');
      if (timer) { w.clearTimeout(timer); timer = null; }
    }
    ['mousedown', 'touchstart'].forEach(function (e) { brand.addEventListener(e, begin, { passive: false }); });
    ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach(function (e) { brand.addEventListener(e, end); });
    brand.addEventListener('click', function (ev) { if (held) ev.preventDefault(); });
  }

  /* ====================================================================
     Modal helpers (shared with the grown-up area)
     ==================================================================== */
  function openModal(contentNode) {
    var m = $('#modal');
    var box = m.querySelector('.modal__box');
    box.innerHTML = '';
    box.appendChild(contentNode);
    m.classList.add('is-on');
    d.addEventListener('keydown', escClose);
  }
  function closeModal() {
    var m = $('#modal');
    m.classList.remove('is-on');
    m.querySelector('.modal__box').innerHTML = '';
    d.removeEventListener('keydown', escClose);
  }
  function escClose(ev) { if (ev.key === 'Escape') closeModal(); }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ------------------------------------------------------------------
     No connection, no play
     SmartTeach is blocked while the device is offline. A session already
     in progress is not thrown away — the screen simply covers it, and the
     child carries on from the same question when the connection returns.
     ------------------------------------------------------------------ */
  var offlineWasShown = false;

  function buildOfflineScreen() {
    var box = $('#offline');
    if (!box) return null;
    if (box.childNodes.length) return box;

    var inner = el('div', 'offline__inner');
    var face = el('div', 'offline__face');
    face.innerHTML = w.ART.svg('sad');
    face.setAttribute('aria-hidden', 'true');
    inner.appendChild(face);

    var h = el('h1', null, 'You are offline');
    h.id = 'offline-title';
    inner.appendChild(h);
    inner.appendChild(el('p', 'offline__text',
      'SmartTeach needs an internet connection to run. Check the wifi, then try again.'));

    var row = el('div', 'btn-row btn-row--center');
    var retry = el('button', 'btn btn--accent btn--lg', 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', function () {
      retry.textContent = 'Checking…';
      recheckConnection().then(function (online) {
        retry.textContent = 'Try again';
        if (online) hideOffline();
      });
    });
    row.appendChild(retry);
    inner.appendChild(row);

    inner.appendChild(el('p', 'offline__small',
      'Nothing has been lost. Whatever was on screen will still be there.'));

    box.appendChild(inner);
    return box;
  }

  /* navigator.onLine only knows whether there is a network, not whether it
     goes anywhere, so confirm with a real request before letting play resume. */
  function recheckConnection() {
    if (!w.navigator.onLine) return Promise.resolve(false);
    if (!w.fetch) return Promise.resolve(true);
    return w.fetch(w.location.href, { method: "HEAD", cache: "no-store" })
      .then(function () { return true; })
      .catch(function () { return false; });
  }

  function showOffline() {
    var box = buildOfflineScreen();
    if (!box) return;
    box.hidden = false;
    offlineWasShown = true;
    if (S) S.stop();
  }

  function hideOffline() {
    var box = $('#offline');
    if (box) box.hidden = true;
    /* say the question again — the child has been staring at a sad face */
    if (offlineWasShown && PLAY.current && PLAY.current()) {
      var cur = PLAY.current();
      if (cur && S) S.say(cur.speak || "");
    }
    offlineWasShown = false;
  }

  function watchConnection() {
    w.addEventListener('offline', showOffline);
    w.addEventListener('online', function () {
      recheckConnection().then(function (ok) { if (ok) hideOffline(); });
    });
    if (!w.navigator.onLine) showOffline();
  }

  /* ------------------------------------------------------------------
     Installing to the home screen
     Chrome and Android hand us an install prompt we can fire from a
     button. iOS has no such API, so there the Settings page explains the
     Share -> Add to Home Screen route instead.
     ------------------------------------------------------------------ */
  var installPrompt = null;

  w.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault();
    installPrompt = ev;
  });

  function canInstall() { return !!installPrompt; }

  function promptInstall() {
    if (!installPrompt) return Promise.resolve(false);
    installPrompt.prompt();
    return installPrompt.userChoice.then(function (res) {
      installPrompt = null;
      return res && res.outcome === 'accepted';
    });
  }

  function isInstalled() {
    return (w.matchMedia && w.matchMedia("(display-mode: standalone)").matches) ||
           w.navigator.standalone === true;
  }

  /* ====================================================================
     Boot
     ==================================================================== */
  function boot() {
    /* switching learner means seeing another child's record, so it is behind
       the same gate as the reports */
    $('#learner-chip').addEventListener('click', function () {
      requireAdult(function () {
        PLAY.stop();
        renderWelcome();
        show('welcome');
      }, 'Change learner');
    });
    $('#home-btn').addEventListener('click', function (ev) {
      ev.preventDefault();
      if (STORE.childLock()) return;          // the logo is the long-press unlock
      PLAY.stop();
      if (!STORE.active()) { renderWelcome(); show('welcome'); return; }
      renderMap(); show('map');
    });
    $('#grown-btn').addEventListener('click', function () {
      PLAY.stop();
      w.GROWNUP.open();
    });
    armLongPress();
    applyChildLock();
    watchConnection();
    $('#modal').addEventListener('click', function (ev) { if (ev.target.id === 'modal') closeModal(); });

    var p = STORE.active();
    if (p) {
      applySettings();
      ensurePlan(p);
      renderLearnerChip();
      renderMap();
      show('map');
    } else {
      renderWelcome();
      show('welcome');
    }
  }

  w.APP = {
    show: show,
    renderMap: renderMap,
    renderWelcome: renderWelcome,
    renderLearnerChip: renderLearnerChip,
    applySettings: applySettings,
    ensurePlan: ensurePlan,
    openModal: openModal,
    closeModal: closeModal,
    startSkill: startSkill,
    isMastered: isMastered,
    esc: esc,
    previewFor: previewFor,
    requireAdult: requireAdult,
    canInstall: canInstall,
    showOffline: showOffline,
    hideOffline: hideOffline,
    promptInstall: promptInstall,
    isInstalled: isInstalled,
    lockAdult: lockAdult,
    applyChildLock: applyChildLock
  };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})(window, document);
