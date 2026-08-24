/* ==========================================================================
   SmartTeach — the grown-up area
   Behind a simple gate: the weekly report, progress against each written
   goal, the raw session record, settings, and data export.
   ========================================================================== */
(function (w, d) {
  'use strict';

  var C = w.CURRICULUM, STORE = w.STORE, P = w.PLANNER, E = w.ENGINE, A;

  var currentTab = 'report';

  function el(tag, cls, text) {
    var n = d.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function $(s) { return d.querySelector(s); }
  function esc(s) { return w.APP.esc(s); }

  /* ====================================================================
     Entry — the gate itself lives in app.js, because switching learner and
     opening the reports have to go through exactly the same check.
     ==================================================================== */
  function open(tab) {
    A = w.APP;
    if (tab) currentTab = tab;
    A.requireAdult(render, 'Grown-ups only');
  }

  /* ====================================================================
     Shell
     ==================================================================== */
  /* Plain words, in the order a parent actually wants them. "Weekly report"
     was the landing tab and nobody could find the settings, so Settings is now
     a named destination in a bar across the top rather than a tab three along
     from something else. */
  var TABS = [
    { id: 'report',   name: 'This week',  hint: 'What happened and what is next' },
    { id: 'progress', name: 'Stats',      hint: 'Every goal and how it is going' },
    { id: 'modules',  name: 'Modules',    hint: 'All the games and their levels' },
    { id: 'check',    name: 'Check',      hint: 'Where they are right now' },
    { id: 'payments', name: 'Plan',       hint: 'Subscription and billing' },
    { id: 'settings', name: 'Settings',   hint: 'Voice, session length, parent code' }
  ];

  function render() {
    var p = STORE.active();
    if (!p) { A.renderWelcome(); A.show('welcome'); return; }

    var host = $('[data-screen="grown"]');
    host.innerHTML = '';
    var wrapEl = el('div', 'wrap pad');

    var head = el('div');
    head.style.marginBottom = '1.4rem';
    head.appendChild(el('span', 'eyebrow', 'Grown-up area'));
    head.appendChild(el('h1', null, p.name + '’s learning record'));
    wrapEl.appendChild(head);

    var panel = el('div', 'tabpanel is-active');
    if (currentTab === 'check') panel.appendChild(checkPanel(p));
    if (currentTab === 'report') panel.appendChild(reportPanel(p));
    if (currentTab === 'progress') panel.appendChild(progressPanel(p));
    if (currentTab === 'modules') panel.appendChild(modulesPanel(p));
    if (currentTab === 'payments') panel.appendChild(paymentsPanel(p));
    if (currentTab === 'settings') panel.appendChild(settingsPanel(p));
    wrapEl.appendChild(panel);

    host.appendChild(wrapEl);
    drawNavBar();
    A.show('grown');
  }

  /* The bar across the top. Always visible while a grown-up is in here, so
     Settings is one obvious tap from wherever they happen to be. */
  function drawNavBar() {
    var bar = d.getElementById('navbar');
    if (!bar) return;
    bar.innerHTML = '';
    bar.hidden = false;

    var back = el('button', 'navbar__item navbar__item--back');
    back.type = 'button';
    back.innerHTML = '<b>Games</b><span>Back to the learner</span>';
    back.addEventListener('click', function () {
      bar.hidden = true;
      A.renderMap();
      A.show('map');
    });
    bar.appendChild(back);

    TABS.forEach(function (t) {
      var b = el('button', 'navbar__item');
      b.type = 'button';
      b.setAttribute('aria-current', t.id === currentTab ? 'page' : 'false');
      b.innerHTML = '<b>' + esc(t.name) + '</b><span>' + esc(t.hint) + '</span>';
      b.addEventListener('click', function () { currentTab = t.id; render(); });
      bar.appendChild(b);
    });
  }

  function hideNavBar() {
    var bar = d.getElementById('navbar');
    if (bar) bar.hidden = true;
  }

  /* ====================================================================
     0. Starting Point Check
     ==================================================================== */
  function checkPanel(p) {
    var AS = w.ASSESS;
    var box = el('div');
    box.id = 'printable';

    var done = AS.completed(p);
    var open = AS.inProgress(p);

    /* ---- intro / controls ---- */
    var top = el('div', 'card card--pad');
    top.style.marginBottom = '1.4rem';
    top.appendChild(el('h2', null, 'Where is ' + esc(p.name) + ' right now?'));
    top.appendChild(el('p', 'lede', 'A structured check across five areas — talking, understanding, matching, early reading and early maths. It steps up until ' + esc(p.name) + ' stops succeeding, and reports the highest step held. No prompts, no hints, no rewards: a score collected under prompting describes the prompt, not the child.'));

    var facts = el('div', 'grid grid-3');
    [
      { h: 'About 15 minutes', t: 'Thirteen short probes. You can stop after any one and pick it up later — progress is saved.' },
      { h: 'Do it again in a month', t: 'The second check sits side by side with the first, so change is visible rather than remembered.' },
      { h: 'It sets the starting levels', t: 'One tap applies the result, so practice begins where ' + p.name + ' actually is instead of at level 1 everywhere.' }
    ].forEach(function (f) {
      var c = el('div', 'card');
      c.appendChild(el('h4', null, f.h));
      c.appendChild(el('p', 'muted', f.t));
      facts.appendChild(c);
    });
    top.appendChild(facts);

    var row = el('div', 'btn-row');
    row.style.marginTop = '1.2rem';
    if (open) {
      var resume = el('button', 'btn btn--accent btn--lg',
        'Resume the check — ' + AS.remaining(open) + ' left');
      resume.type = 'button';
      resume.addEventListener('click', function () { startCheckRun(p, open); });
      row.appendChild(resume);
      var drop = el('button', 'btn btn--ghost', 'Discard this one');
      drop.type = 'button';
      drop.addEventListener('click', function () {
        if (!w.confirm('Discard the check in progress?')) return;
        AS.abandon(p, open);
        render();
      });
      row.appendChild(drop);
    } else {
      var startBtn = el('button', 'btn btn--accent btn--lg',
        done.length ? 'Start a new check' : 'Start the first check');
      startBtn.type = 'button';
      startBtn.addEventListener('click', function () {
        var chk = AS.begin(p);
        startCheckRun(p, chk);
      });
      row.appendChild(startBtn);
    }
    if (done.length) {
      var printBtn = el('button', 'btn btn--ghost', 'Print / save as PDF');
      printBtn.type = 'button';
      printBtn.addEventListener('click', function () { w.print(); });
      row.appendChild(printBtn);
    }
    top.appendChild(row);
    box.appendChild(top);

    /* ---- the honest framing, before any numbers ---- */
    var disc = el('div', 'callout-card card card--pad');
    disc.style.marginBottom = '1.4rem';
    disc.style.background = '#FBEEDA';
    disc.style.borderColor = '#EBCD9A';
    disc.appendChild(el('h4', null, 'Please read this before using the results'));
    disc.appendChild(el('p', null, AS.DISCLAIMER));
    box.appendChild(disc);

    if (!done.length) {
      var none = el('div', 'card card--pad');
      none.appendChild(el('h3', null, 'No completed check yet'));
      none.appendChild(el('p', 'muted', 'Run the first one to get a baseline. It is worth doing on a good day, when ' + esc(p.name) + ' is rested — the point is to find out what they can do, not what they can do while tired.'));
      box.appendChild(none);
      return box;
    }

    /* ---- comparison, if there are two ---- */
    if (done.length >= 2) {
      box.appendChild(comparisonCard(AS.compare(done[done.length - 2], done[done.length - 1])));
    }

    /* ---- the latest profile ---- */
    var latest = done[done.length - 1];
    box.appendChild(profileCard(p, latest, AS.summarise(latest)));

    /* ---- history ---- */
    if (done.length > 1) {
      var hist = el('div', 'card card--pad');
      hist.style.marginTop = '1.4rem';
      hist.appendChild(el('h3', null, 'All checks'));
      var ul = el('ul');
      done.slice().reverse().forEach(function (c) {
        var s = AS.summarise(c);
        ul.appendChild(el('li', null, c.label + ' — ' + new Date(c.completedAt).toLocaleDateString() +
          ' · ' + s.totals.skillsChecked + ' skills · ' + s.totals.trials + ' questions'));
      });
      hist.appendChild(ul);
      box.appendChild(hist);
    }

    return box;
  }

  function comparisonCard(cmp) {
    var card = el('div', 'card card--pad');
    card.style.marginBottom = '1.4rem';
    card.appendChild(el('span', 'eyebrow', 'Change over ' + cmp.days + ' days'));
    card.appendChild(el('h3', null, cmp.headline));

    var scroll = el('div', 'table-scroll');
    var table = el('table');
    table.innerHTML = '<thead><tr><th>Area</th><th>First check</th><th>Latest check</th><th>Change</th></tr></thead>';
    var tb = el('tbody');
    cmp.domains.forEach(function (d) {
      if (!d.comparable) return;
      var arrow = d.change > 0 ? '▲' : (d.change < 0 ? '▼' : '–');
      var colour = d.change > 0 ? 'var(--good)' : (d.change < 0 ? 'var(--warn)' : 'var(--ink-soft)');
      var tr = el('tr');
      tr.innerHTML =
        '<td><span class="dom-cell">' + w.ART.svg(d.domain.icon) + '<b>' + esc(d.domain.name) + '</b></span></td>' +
        '<td>' + esc(d.fromBand.label) + '</td>' +
        '<td>' + esc(d.toBand.label) + '</td>' +
        '<td style="color:' + colour + ';font-weight:700">' + arrow + ' ' + (d.change > 0 ? '+' : '') + d.change + ' points</td>';
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    scroll.appendChild(table);
    card.appendChild(scroll);

    if (cmp.gained.length) {
      var g = el('div');
      g.style.marginTop = '1rem';
      g.appendChild(el('h4', null, 'Moved up'));
      var ul = el('ul');
      cmp.gained.forEach(function (m) {
        ul.appendChild(el('li', null, m.skill.name + ': step ' + m.from + ' → ' + m.to + ' — now ' + w.CURRICULUM.canDo(m.skill, m.to).toLowerCase()));
      });
      g.appendChild(ul);
      card.appendChild(g);
    }
    if (cmp.lost.length) {
      var l = el('div');
      l.appendChild(el('h4', null, 'Stepped back'));
      var ul2 = el('ul');
      cmp.lost.forEach(function (m) { ul2.appendChild(el('li', null, m.skill.name + ': step ' + m.from + ' → ' + m.to)); });
      l.appendChild(ul2);
      card.appendChild(l);
    }
    return card;
  }

  function profileCard(p, check, sum) {
    var AS = w.ASSESS;
    var box = el('div');

    var head = el('div', 'card card--pad');
    head.style.marginBottom = '1.4rem';
    var rule = el('div', 'rule-4');
    rule.setAttribute('aria-hidden', 'true');
    rule.style.marginBottom = '1rem';
    head.appendChild(rule);
    head.appendChild(el('span', 'eyebrow', check.label));
    head.appendChild(el('h3', null, 'Present levels for ' + esc(p.name)));
    head.appendChild(el('p', 'muted', 'Completed ' + new Date(check.completedAt).toLocaleDateString() +
      ' · ' + sum.totals.skillsChecked + ' of ' + sum.totals.skillsTotal + ' areas checked · ' +
      sum.totals.trials + ' questions · about ' + Math.max(1, sum.totals.minutes) + ' minutes'));

    var apply = el('button', 'btn btn--primary', 'Set practice levels from this check');
    apply.type = 'button';
    apply.addEventListener('click', function () {
      var n = AS.applyToLevels(p, check);
      apply.textContent = 'Applied to ' + n + ' skill' + (n === 1 ? '' : 's') + ' ✓';
      apply.disabled = true;
      A.renderMap();
    });
    head.appendChild(apply);
    box.appendChild(head);

    /* strengths / priorities */
    var sp = el('div', 'grid grid-2');
    sp.style.marginBottom = '1.4rem';
    var st = el('div', 'card');
    st.appendChild(el('h4', null, 'Strongest areas'));
    if (sum.strengths.length) {
      var u1 = el('ul');
      sum.strengths.forEach(function (r) { u1.appendChild(el('li', null, r.can)); });
      st.appendChild(u1);
    } else st.appendChild(el('p', 'muted', 'Everything is at an early stage right now. That is a starting point, not a verdict.'));
    sp.appendChild(st);

    var pr = el('div', 'card');
    pr.appendChild(el('h4', null, 'Where to start teaching'));
    if (sum.priorities.length) {
      var u2 = el('ul');
      sum.priorities.forEach(function (r) {
        u2.appendChild(el('li', null, r.skill.name + ' — next step: ' + (r.next || r.can || 'begin at step 1').toLowerCase()));
      });
      pr.appendChild(u2);
    } else pr.appendChild(el('p', 'muted', 'No area is below half. Keep going and re-check in a month.'));
    sp.appendChild(pr);
    box.appendChild(sp);

    /* domain by domain */
    C.DOMAINS.forEach(function (dom, i) {
      var d = sum.domains[i];
      var card = el('div', 'card card--pad goal-card');
      card.style.marginBottom = '1.2rem';
      card.style.setProperty('--strand', domColour(dom.id));

      var h = el('div');
      h.style.display = 'flex';
      h.style.flexWrap = 'wrap';
      h.style.gap = '.7rem';
      h.style.alignItems = 'center';
      var domMark = el('span', 'dom-mark');
      domMark.innerHTML = w.ART.svg(dom.icon);
      h.appendChild(domMark);
      h.appendChild(el('h3', null, dom.name));
      h.appendChild(el('span', 'chip' + (d.band.tone ? ' chip--' + d.band.tone : ''), d.band.label));
      card.appendChild(h);
      card.appendChild(el('p', 'muted', dom.what + '  Sometimes called “' + dom.formal + '”.'));

      var line = el('div', 'goal-line');
      var meter = el('span', 'meter');
      var fill = el('i');
      fill.style.width = d.pct + '%';
      meter.appendChild(fill);
      line.appendChild(meter);
      line.appendChild(el('span', 'meter-val', d.pct + '%'));
      card.appendChild(line);
      card.appendChild(el('p', 'muted', 'The bar is how far through the teaching steps ' + esc(p.name) + ' has got in this area — not a score against other children.'));

      if (d.canDo.length) {
        card.appendChild(el('h4', null, 'Can do now'));
        var u = el('ul');
        d.canDo.forEach(function (t) { u.appendChild(el('li', null, t)); });
        card.appendChild(u);
      }
      if (d.next.length) {
        card.appendChild(el('h4', null, 'Working on next'));
        var u2b = el('ul');
        d.next.forEach(function (t) { u2b.appendChild(el('li', null, t)); });
        card.appendChild(u2b);
      }

      var ccs = el('div');
      var seen = {};
      C.skillsInDomain(dom.id).forEach(function (s) {
        s.cc.forEach(function (c) {
          if (seen[c.code]) return;
          seen[c.code] = true;
          var chip = el('span', 'cc-chip', c.code);
          chip.title = c.text;
          ccs.appendChild(chip);
        });
      });
      card.appendChild(ccs);
      box.appendChild(card);
    });

    var foot = el('div', 'card card--pad');
    foot.appendChild(el('h4', null, 'How to read this'));
    foot.appendChild(el('p', 'muted', AS.DISCLAIMER));
    box.appendChild(foot);

    return box;
  }

  function domColour(id) {
    return ({ talking: 'var(--s-comm)', understanding: 'var(--s-words)', matching: 'var(--s-colors)',
              reading: 'var(--s-words)', maths: 'var(--s-numbers)' })[id] || 'var(--slate-500)';
  }

  /* Runs the probes one skill after another on the play screen. */
  function startCheckRun(p, check) {
    var AS = w.ASSESS;
    var host = d.querySelector('[data-screen="play"]');

    function step() {
      var skillId = AS.nextSkill(check);
      if (!skillId) {
        check.completedAt = check.completedAt || Date.now();
        STORE.commit();
        currentTab = 'check';
        render();
        return;
      }
      host.innerHTML = '';
      A.show('play');
      AS.runSkill(p, check, skillId, host,
        function () { step(); },
        function () { currentTab = 'check'; render(); });
    }

    /* a short, calm lead-in so the child is not dropped straight into it */
    var body = el('div');
    body.appendChild(el('h2', null, 'Ready?'));
    body.appendChild(el('p', null, 'There are no hints in this one, and getting things wrong is completely fine — that is how it finds the right starting point. Sit with ' + esc(p.name) + ' but try not to help.'));
    body.appendChild(el('p', 'muted', AS.remaining(check) + ' short activities left. You can stop at any point and come back.'));
    var go = el('button', 'btn btn--accent btn--lg', 'Begin');
    go.type = 'button';
    go.style.width = '100%';
    go.addEventListener('click', function () { A.closeModal(); step(); });
    body.appendChild(go);
    A.openModal(body);
  }

  /* ====================================================================
     Modules — every game, what it teaches, and where this child is on it
     ==================================================================== */
  function modulesPanel(p) {
    var box = el('div');
    box.appendChild(el('p', 'lede', 'All ' + C.SKILLS.length + ' activities. Each one shows the level ' + esc(p.name) +
      ' is on, the goal it works towards, and the standard it maps to. Tap any of them to play it now.'));

    C.STRANDS.forEach(function (strand) {
      var section = el('section', 'strand strand-' + strand.id);
      var h = el('h2', 'strand__title');
      h.innerHTML = w.ART.svg(strand.icon, { cls: 'strand__mark' }) + ' ' + esc(strand.name);
      section.appendChild(h);

      var grid = el('div', 'grid grid-2');
      C.skillsIn(strand.id).forEach(function (skill) {
        var rec = p.skills[skill.id] || { level: 1, sessions: [] };
        var lv = E.levelOf(skill, rec.level);
        var card = el('div', 'card module-line strand-' + strand.id);

        var prev = A.previewFor(skill);
        prev.classList.add('module-line__preview');
        card.appendChild(prev);

        var body = el('div', 'module-line__body');
        body.appendChild(el('h4', null, skill.name + (skill.game === 'catch' ? '  · moving' : '')));
        body.appendChild(el('p', 'muted', skill.goal));
        body.appendChild(el('p', 'muted', 'Now on step ' + rec.level + ' of ' + skill.levels.length +
          ' — ' + lv.name + '. ' + lv.note));

        var ccs = el('div');
        skill.cc.forEach(function (c) {
          var chip = el('span', 'cc-chip', c.code);
          chip.title = c.text;
          ccs.appendChild(chip);
        });
        body.appendChild(ccs);

        var go = el('button', 'btn btn--ghost btn--sm', 'Play this now');
        go.type = 'button';
        go.addEventListener('click', function () { hideNavBar(); A.startSkill(skill.id); });
        body.appendChild(go);

        card.appendChild(body);
        grid.appendChild(card);
      });
      section.appendChild(grid);
      box.appendChild(section);
    });
    return box;
  }

  /* ====================================================================
     Plan — subscription. No billing is wired up, and it says so.
     ==================================================================== */
  function paymentsPanel(p) {
    var box = el('div');

    var head = el('div', 'card card--pad');
    head.style.marginBottom = '1.2rem';
    head.appendChild(el('span', 'eyebrow', 'Your plan'));
    head.appendChild(el('h2', null, 'Free while SmartTeach is in testing'));
    head.appendChild(el('p', 'lede', 'You have everything switched on: all ' + C.SKILLS.length +
      ' activities, unlimited learners on this device, the weekly reports, the Starting Point Check and full data export. Nothing is limited and nothing expires.'));

    var callout = el('div', 'card');
    callout.style.background = '#FBEEDA';
    callout.style.borderColor = '#E3C48C';
    callout.innerHTML = '<b>There is no payment system connected yet.</b>' +
      '<p class="muted" style="margin:.4rem 0 0">This page is here so the shape of it is agreed before any money moves. ' +
      'No card details are collected anywhere in this app, and no page here can take a payment. ' +
      'When billing is added it will go through a proper payment provider — the app itself will never hold card details.</p>';
    head.appendChild(callout);
    box.appendChild(head);

    var plans = [
      { name: 'Family', price: 'TBC', per: 'per month',
        who: 'One family, up to three children.',
        has: ['Every activity and every level', 'Weekly report and plan', 'Starting Point Check', 'Works offline on any device'] },
      { name: 'Therapist', price: 'TBC', per: 'per month', featured: true,
        who: 'An SLP, BCBA or teacher with a caseload.',
        has: ['Everything in Family', 'Unlimited learners', 'CSV export for session notes', 'Goal-linked reporting for reviews'] },
      { name: 'School', price: 'TBC', per: 'per year',
        who: 'A classroom, school or district.',
        has: ['Everything in Therapist', 'Staff accounts', 'Data agreement (DPA)', 'Onboarding and training'] }
    ];

    var grid = el('div', 'grid grid-3');
    plans.forEach(function (pl) {
      var c = el('div', 'card card--pad' + (pl.featured ? ' card--featured' : ''));
      c.appendChild(el('h3', null, pl.name));
      var amt = el('div', 'price-amt', pl.price);
      amt.appendChild(el('small', null, ' ' + pl.per));
      c.appendChild(amt);
      c.appendChild(el('p', 'muted', pl.who));
      var ul = el('ul');
      pl.has.forEach(function (t) { ul.appendChild(el('li', null, t)); });
      c.appendChild(ul);
      var chip = el('span', 'chip', 'Not yet priced');
      c.appendChild(chip);
      grid.appendChild(c);
    });
    box.appendChild(grid);

    var note = el('div', 'card card--pad');
    note.style.marginTop = '1.2rem';
    note.appendChild(el('h3', null, 'What happens to your data if you stop paying'));
    note.appendChild(el('p', 'muted', 'Nothing. Every record lives on your own device, not on a server, so it cannot be locked behind a subscription. Export a backup from Settings whenever you like — it is yours.'));
    box.appendChild(note);

    return box;
  }

  /* ====================================================================
     1. Weekly report
     ==================================================================== */
  function reportPanel(p) {
    var box = el('div');
    box.id = 'printable';

    var live = P.thisWeek(p);
    var lastReport = p.reports.length ? p.reports[p.reports.length - 1] : null;
    var plan = P.activePlan(p);

    /* ---- header ---- */
    var top = el('div', 'card card--pad');
    top.style.marginBottom = '1.4rem';
    var rule = el('div', 'rule-4');
    rule.setAttribute('aria-hidden', 'true');
    rule.style.marginBottom = '1.1rem';
    top.appendChild(rule);

    var flex = el('div');
    flex.style.display = 'flex';
    flex.style.flexWrap = 'wrap';
    flex.style.gap = '1rem';
    flex.style.justifyContent = 'space-between';
    flex.style.alignItems = 'flex-start';

    var left = el('div');
    left.appendChild(el('h2', null, plan ? plan.headline : 'Weekly report'));
    left.appendChild(el('p', 'muted',
      'Week in progress: ' + live.label + ' · report generated ' + new Date().toLocaleDateString()));
    flex.appendChild(left);

    var actions = el('div', 'btn-row');
    var gen = el('button', 'btn btn--primary', 'Run the weekly review now');
    gen.type = 'button';
    gen.addEventListener('click', function () {
      P.review(p, Date.now() - 7 * 86400000);
      render();
    });
    var print = el('button', 'btn btn--ghost', 'Print / save as PDF');
    print.type = 'button';
    print.addEventListener('click', function () { w.print(); });
    actions.appendChild(gen); actions.appendChild(print);
    flex.appendChild(actions);
    top.appendChild(flex);

    /* totals */
    var stats = el('div', 'stat-row');
    stats.style.marginTop = '1.2rem';
    [
      { v: live.totals.trials, l: 'Questions answered' },
      { v: live.totals.daysPractised, l: 'Days practised' },
      { v: P.pct(live.totals.mastery) + '%', l: 'Met the level' },
      { v: P.pct(live.totals.independence) + '%', l: 'Fully independent' },
      { v: live.totals.breaks, l: 'Breaks requested' }
    ].forEach(function (s) {
      var c = el('div', 'stat');
      c.appendChild(el('b', null, String(s.v)));
      c.appendChild(el('span', null, s.l));
      stats.appendChild(c);
    });
    top.appendChild(stats);
    box.appendChild(top);

    if (!live.totals.trials && !lastReport) {
      var empty = el('div', 'card card--pad');
      empty.appendChild(el('h3', null, 'Nothing to report yet'));
      empty.appendChild(el('p', 'muted', 'Once ' + esc(p.name) + ' has completed a few sessions, this page fills with a plain-English summary of what happened, what it means, and what the program will do differently next week.'));
      box.appendChild(empty);
      return box;
    }

    /* ---- wins and concerns ---- */
    var source = live.totals.trials ? live : lastReport;
    var grid = el('div', 'grid grid-2');
    grid.style.marginBottom = '1.4rem';

    var wins = el('div', 'card');
    wins.appendChild(el('h3', null, 'What went well'));
    if (source.wins.length) {
      var ul = el('ul');
      source.wins.slice(0, 6).forEach(function (t) { ul.appendChild(el('li', null, t)); });
      wins.appendChild(ul);
    } else wins.appendChild(el('p', 'muted', 'Nothing has met a criterion yet this week — that is normal early on.'));
    grid.appendChild(wins);

    var concerns = el('div', 'card');
    concerns.appendChild(el('h3', null, 'What needs attention'));
    if (source.concerns.length) {
      var ul2 = el('ul');
      source.concerns.slice(0, 6).forEach(function (t) { ul2.appendChild(el('li', null, t)); });
      concerns.appendChild(ul2);
    } else concerns.appendChild(el('p', 'muted', 'No patterns of concern in the data.'));
    grid.appendChild(concerns);
    box.appendChild(grid);

    /* ---- skill by skill ---- */
    var skillCard = el('div', 'card card--pad');
    skillCard.style.marginBottom = '1.4rem';
    skillCard.appendChild(el('h3', null, 'Skill by skill'));
    var scroll = el('div', 'table-scroll');
    var table = el('table');
    table.innerHTML =
      '<thead><tr><th>Skill</th><th>Status</th><th>Level</th><th class="num">Questions</th>' +
      '<th class="num" title="Correct first time, needing no more help than the level provides. This is what advancement is judged on.">Met the level</th>' +
      '<th class="num" title="Correct with no prompt at all.">Fully independent</th>' +
      '<th>Errors concentrated on</th></tr></thead>';
    var tb = el('tbody');
    source.perSkill.filter(function (s) { return s.trials > 0; }).forEach(function (s) {
      var skill = C.skill(s.skillId);
      var st = P.STATE_TEXT[s.state];
      var tr = el('tr');
      var move = s.levelEnd > s.levelStart ? ' ↑' : (s.levelEnd < s.levelStart ? ' ↓' : '');
      tr.innerHTML =
        '<td><b>' + esc(skill.name) + '</b><br><span class="muted">' + esc(C.strand(skill.strand).name) + '</span></td>' +
        '<td><span class="chip ' + (st.tone ? 'chip--' + st.tone : '') + '">' + st.chip + '</span></td>' +
        '<td>' + s.levelStart + ' → ' + s.levelEnd + move + ' <span class="muted">of ' + s.topLevel + '</span></td>' +
        '<td class="num">' + s.trials + '</td>' +
        '<td class="num"><b>' + P.pct(s.mastery) + '%</b></td>' +
        '<td class="num">' + P.pct(s.independence) + '%</td>' +
        '<td>' + (s.weakItems.length ? esc(s.weakItems.map(function (i) { return i.label; }).join(', ')) : '<span class="muted">no clear pattern</span>') + '</td>';
      tb.appendChild(tr);
    });
    if (!tb.children.length) tb.appendChild(el('tr')).innerHTML = '<td colspan="7" class="muted">No practice recorded in this window.</td>';
    table.appendChild(tb);
    scroll.appendChild(table);
    skillCard.appendChild(scroll);
    box.appendChild(skillCard);

    /* ---- next week's plan ---- */
    if (plan) {
      var planCard = el('div', 'card card--pad');
      planCard.style.marginBottom = '1.4rem';
      planCard.appendChild(el('span', 'eyebrow', plan.label));
      planCard.appendChild(el('h3', null, 'What the program will do next'));
      planCard.appendChild(el('p', 'muted', 'These changes are already live. When ' + esc(p.name) + ' opens a skill below, the level, the session length and the items chosen have been set by this plan.'));

      plan.focus.forEach(function (f, i) {
        var skill = C.skill(f.skillId);
        var item = el('div', 'card goal-card strand-' + skill.strand);
        item.style.marginTop = '1rem';
        var h = el('div');
        h.style.display = 'flex';
        h.style.gap = '.7rem';
        h.style.alignItems = 'baseline';
        h.style.flexWrap = 'wrap';
        h.appendChild(el('span', 'chip', 'Priority ' + (i + 1)));
        h.appendChild(el('h4', null, skill.name));
        h.appendChild(el('span', 'chip', 'Level ' + f.level));
        h.appendChild(el('span', 'chip', f.sessionsTarget + ' sessions'));
        h.appendChild(el('span', 'chip', f.trialsPerSession + ' questions each'));
        item.appendChild(h);
        item.appendChild(el('p', null, f.action));
        item.appendChild(el('p', 'muted', f.why));
        if (f.focusLabels && f.focusLabels.length) {
          var t = el('p', 'muted');
          t.innerHTML = '<b>Targeted items:</b> ' + esc(f.focusLabels.join(', ')) +
            ' — about two thirds of questions will use these.';
          item.appendChild(t);
        }
        planCard.appendChild(item);
      });

      if (plan.maintenance && plan.maintenance.length) {
        var m = el('p', 'muted');
        m.style.marginTop = '1rem';
        m.innerHTML = '<b>Maintenance:</b> ' + esc(plan.maintenance.map(function (x) { return x.name; }).join(', ')) +
          ' — mastered, one short session each to hold it.';
        planCard.appendChild(m);
      }
      box.appendChild(planCard);

      /* ---- settings the plan recommends ---- */
      if (plan.advice && plan.advice.length) {
        var adv = el('div', 'card card--pad');
        adv.style.marginBottom = '1.4rem';
        adv.appendChild(el('h3', null, 'Recommended changes to how the app behaves'));
        plan.advice.forEach(function (a) {
          var row = el('div', 'setting-row');
          var txt = el('div', 'setting-row__text');
          txt.innerHTML = '<b>' + esc(a.label) + ' — ' + esc(String(a.from)) + ' → ' + esc(String(a.to)) + '</b>' +
                          '<span>' + esc(a.why) + '</span>';
          row.appendChild(txt);
          var btn = el('button', 'btn btn--ghost', 'Apply');
          btn.type = 'button';
          btn.addEventListener('click', function () {
            p.settings[a.key] = a.to;
            STORE.commit();
            A.applySettings();
            btn.textContent = 'Applied ✓';
            btn.disabled = true;
          });
          row.appendChild(btn);
          adv.appendChild(row);
        });
        box.appendChild(adv);
      }
    }

    /* ---- basis ---- */
    var basis = el('div', 'card card--pad');
    basis.appendChild(el('h3', null, 'How these decisions are made'));
    var ul3 = el('ul');
    [
      'A level moves up only after ' + P.pct(C.MASTERY.accuracyToAdvance) + '% independent responding across ' + C.MASTERY.sessionsToAdvance + ' consecutive sessions — a mastery criterion written the way an IEP goal is written, not a single good run.',
      'A level steps back automatically below ' + P.pct(C.MASTERY.accuracyToDrop) + '% accuracy, because practising errors builds errors.',
      'Every level asks the child to tell at least two things apart. The first level makes that choice easy and highlights the answer, so the child succeeds — but there is still a real decision to make. Help then fades: highlighted → highlighted after a pause → a nudge if needed → nothing.',
      'Each session finishes with two stretch questions from the level above. They do not count towards the criterion, so trying something harder can never cost the child anything.',
      'Only independent correct responses count towards mastery. A correct answer after a prompt is teaching, and is recorded separately.',
      'Targeted items come from this child’s own error pattern, not from a generic scope-and-sequence.'
    ].forEach(function (t) { ul3.appendChild(el('li', null, t)); });
    basis.appendChild(ul3);
    var note = el('p', 'muted');
    note.innerHTML = '<b>Please read this.</b> SmartTeach is an instructional tool. It records what a child did during practice and adjusts the practice accordingly. It does not assess, diagnose, or establish educational need, and its reports are not a substitute for evaluation by a qualified professional. Use them as evidence alongside that evaluation, never instead of it.';
    basis.appendChild(note);
    box.appendChild(basis);

    return box;
  }

  /* ====================================================================
     2. Goals & progress
     ==================================================================== */
  function progressPanel(p) {
    var box = el('div');
    box.appendChild(el('p', 'lede', 'Every skill states the goal it serves and the standard it maps to. The bar is progress through the levels of that skill.'));

    C.STRANDS.forEach(function (strand) {
      var section = el('section', 'strand strand-' + strand.id);
      var sh = el('h2', 'strand__title');
      sh.innerHTML = w.ART.svg(strand.icon, { cls: 'strand__mark' }) + ' ' + esc(strand.name);
      section.appendChild(sh);
      var grid = el('div', 'grid grid-2');
      C.skillsIn(strand.id).forEach(function (skill) {
        var rec = p.skills[skill.id] || { level: 1, sessions: [] };
        var mastered = A.isMastered(p, skill);
        var recent = (rec.sessions || []).slice(-3);
        var ind = recent.length ? recent.reduce(function (a, s) { return a + s.independence; }, 0) / recent.length : 0;
        var pctLevel = Math.round(((rec.level - 1) / skill.levels.length) * 100);

        var card = el('div', 'card goal-card strand-' + strand.id);
        card.appendChild(el('h4', null, skill.name));
        card.appendChild(el('p', 'muted', skill.goal));

        var line = el('div', 'goal-line');
        line.appendChild(el('span', 'chip' + (mastered ? ' chip--good' : ''), mastered ? 'Mastered' : 'Level ' + rec.level + '/' + skill.levels.length));
        var meter = el('span', 'meter');
        var fill = el('i');
        fill.style.width = (mastered ? 100 : pctLevel) + '%';
        meter.appendChild(fill);
        line.appendChild(meter);
        line.appendChild(el('span', 'meter-val', P.pct(ind) + '%'));
        card.appendChild(line);
        card.appendChild(el('p', 'muted', recent.length
          ? 'Independence across the last ' + recent.length + ' session' + (recent.length === 1 ? '' : 's') + '. Current level: ' + E.levelOf(skill, rec.level).name + ' — ' + E.levelOf(skill, rec.level).note
          : 'Not started yet.'));

        var cc = el('div');
        skill.cc.forEach(function (s) {
          var chip = el('span', 'cc-chip', s.code);
          chip.title = s.text;
          cc.appendChild(chip);
        });
        card.appendChild(cc);
        grid.appendChild(card);
      });
      section.appendChild(grid);
      box.appendChild(section);
    });
    box.appendChild(el("h2", null, "Session record"));
    box.appendChild(sessionsPanel(p));
    return box;
  }

  /* ====================================================================
     3. Session record
     ==================================================================== */
  function sessionsPanel(p) {
    var box = el('div');
    var rows = [];
    Object.keys(p.skills).forEach(function (id) {
      (p.skills[id].sessions || []).forEach(function (s) { rows.push(s); });
    });
    rows.sort(function (a, b) { return b.at - a.at; });

    if (!rows.length) {
      box.appendChild(el('p', 'lede', 'No sessions recorded yet.'));
      return box;
    }

    box.appendChild(el('p', 'lede', rows.length + ' sessions recorded. Newest first.'));
    var scroll = el('div', 'table-scroll');
    var table = el('table');
    table.innerHTML = '<thead><tr><th>When</th><th>Skill</th><th>Level</th><th class="num">Questions</th>' +
      '<th class="num">Correct</th><th class="num">Independent</th><th class="num">Minutes</th></tr></thead>';
    var tb = el('tbody');
    rows.slice(0, 200).forEach(function (s) {
      var skill = C.skill(s.skill);
      var tr = el('tr');
      tr.innerHTML =
        '<td>' + new Date(s.at).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</td>' +
        '<td>' + esc(skill ? skill.name : s.skill) + '</td>' +
        '<td class="num">' + s.level + '</td>' +
        '<td class="num">' + s.trials + '</td>' +
        '<td class="num">' + s.correct + '</td>' +
        '<td class="num">' + P.pct(s.independence) + '%</td>' +
        '<td class="num">' + Math.max(1, Math.round((s.durationMs || 0) / 60000)) + '</td>';
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    scroll.appendChild(table);
    box.appendChild(scroll);
    return box;
  }

  /* ====================================================================
     4. Settings
     ==================================================================== */
  function settingsPanel(p) {
    var box = el('div');
    var s = p.settings;

    function toggle(key, label, why) {
      var row = el('div', 'setting-row');
      var txt = el('div', 'setting-row__text');
      txt.innerHTML = '<b>' + esc(label) + '</b><span>' + esc(why) + '</span>';
      row.appendChild(txt);
      var sw = el('button', 'switch');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-checked', String(!!s[key]));
      sw.setAttribute('aria-label', label);
      sw.addEventListener('click', function () {
        s[key] = !s[key];
        sw.setAttribute('aria-checked', String(!!s[key]));
        STORE.commit();
        A.applySettings();
      });
      row.appendChild(sw);
      return row;
    }

    function stepper(key, label, why, min, max, step, suffix) {
      var row = el('div', 'setting-row');
      var txt = el('div', 'setting-row__text');
      txt.innerHTML = '<b>' + esc(label) + '</b><span>' + esc(why) + '</span>';
      row.appendChild(txt);
      var box2 = el('div', 'stepper');
      var minus = el('button', null, '−'); minus.type = 'button'; minus.setAttribute('aria-label', 'Less ' + label);
      var out = el('output', null, s[key] + (suffix || ''));
      var plus = el('button', null, '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'More ' + label);
      function set(v) {
        s[key] = Math.max(min, Math.min(max, v));
        out.textContent = s[key] + (suffix || '');
        STORE.commit();
      }
      minus.addEventListener('click', function () { set(s[key] - step); });
      plus.addEventListener('click', function () { set(s[key] + step); });
      box2.appendChild(minus); box2.appendChild(out); box2.appendChild(plus);
      row.appendChild(box2);
      return row;
    }

    /* ---- putting it on the home screen ---- */
    var installCard = el('div', 'card card--pad');
    installCard.appendChild(el('h3', null, 'Install on this device'));

    if (A.isInstalled()) {
      installCard.appendChild(el('p', 'muted', 'Already installed — SmartTeach is running as an app on this device. It works with no internet.'));
    } else if (A.canInstall()) {
      installCard.appendChild(el('p', 'muted', 'Add SmartTeach to the home screen. It gets its own icon, opens full screen with no browser bar for a child to wander into, and works with no internet.'));
      var installBtn = el('button', 'btn btn--accent', 'Install SmartTeach');
      installBtn.type = 'button';
      installBtn.addEventListener('click', function () {
        A.promptInstall().then(function (ok) {
          installBtn.textContent = ok ? 'Installed' : 'Not installed';
          installBtn.disabled = ok;
        });
      });
      installCard.appendChild(installBtn);
    } else {
      installCard.appendChild(el('p', 'muted', 'Add SmartTeach to the home screen and it gets its own icon, opens full screen with no browser bar, and works with no internet.'));
      var how = el('div', 'grid grid-2');
      [
        { h: 'On an iPad or iPhone', t: 'In Safari, tap the Share button (the square with the arrow), scroll down, and tap "Add to Home Screen". It must be Safari — Chrome on iOS cannot do this.' },
        { h: 'On Android', t: 'In Chrome, tap the three dots and choose "Install app" or "Add to Home screen".' }
      ].forEach(function (x) {
        var c = el('div', 'card');
        c.appendChild(el('h4', null, x.h));
        c.appendChild(el('p', 'muted', x.t));
        how.appendChild(c);
      });
      installCard.appendChild(how);
      var note = el('p', 'muted');
      note.style.marginTop = '.6rem';
      note.textContent = 'Installing only works when SmartTeach is opened from a web address. Opened straight from a file on the computer it still runs perfectly — it just cannot be installed.';
      installCard.appendChild(note);
    }
    installCard.style.marginBottom = '1.2rem';
    box.appendChild(installCard);

    /* ---- keeping the child inside their own part of the app ---- */
    var lockCard = el('div', 'card card--pad');
    lockCard.appendChild(el('h3', null, 'Parent code and child lock'));
    lockCard.appendChild(el('p', 'muted', 'A child who taps everything should not end up in the reports, the settings, or another learner\u2019s record. These two settings keep them in their own activities.'));

    var pinRow = el('div', 'setting-row');
    var pinText = el('div', 'setting-row__text');
    pinText.innerHTML = '<b>Parent code</b><span>' +
      (STORE.hasPin()
        ? 'A code is set. It is needed to open this area or to change learner.'
        : 'No code set, so this area sits behind a multiplication question instead. A code is quicker for you and harder for a child.') +
      '</span>';
    pinRow.appendChild(pinText);
    var pinBtn = el('button', 'btn btn--ghost', STORE.hasPin() ? 'Change code' : 'Set a code');
    pinBtn.type = 'button';
    pinBtn.addEventListener('click', setPinDialog);
    pinRow.appendChild(pinBtn);
    lockCard.appendChild(pinRow);

    if (STORE.hasPin()) {
      var clearRow = el('div', 'setting-row');
      var clearText = el('div', 'setting-row__text');
      clearText.innerHTML = '<b>Remove the code</b><span>Goes back to the multiplication question.</span>';
      clearRow.appendChild(clearText);
      var clearBtn = el('button', 'btn btn--danger', 'Remove');
      clearBtn.type = 'button';
      clearBtn.addEventListener('click', function () {
        if (!w.confirm('Remove the parent code?')) return;
        STORE.setPin(null);
        if (STORE.childLock()) { STORE.childLock(false); }
        A.applyChildLock();
        render();
      });
      clearRow.appendChild(clearBtn);
      lockCard.appendChild(clearRow);
    }

    var lockRow = el('div', 'setting-row');
    var lockText = el('div', 'setting-row__text');
    lockText.innerHTML = '<b>Child lock</b><span>Hides the learner button and this whole area. To get back in, press and hold the SmartTeach logo for about three seconds, then enter the code. Needs a parent code first.</span>';
    lockRow.appendChild(lockText);
    var lockSw = el('button', 'switch');
    lockSw.type = 'button';
    lockSw.setAttribute('role', 'switch');
    lockSw.setAttribute('aria-checked', String(STORE.childLock()));
    lockSw.setAttribute('aria-label', 'Child lock');
    if (!STORE.hasPin()) { lockSw.disabled = true; lockSw.style.opacity = '.45'; }
    lockSw.addEventListener('click', function () {
      if (!STORE.hasPin()) return;
      var on = !STORE.childLock();
      STORE.childLock(on);
      lockSw.setAttribute('aria-checked', String(on));
      A.applyChildLock();
    });
    lockRow.appendChild(lockSw);
    lockCard.appendChild(lockRow);

    var honest = el('p', 'muted');
    honest.style.marginTop = '.6rem';
    honest.innerHTML = '<b>Worth knowing:</b> this is a child-deterrent, not security. The code is stored on this device in plain text, and an older child who is determined will get past it. On a tablet, use it alongside Guided Access on iPad or app pinning on Android.';
    lockCard.appendChild(honest);
    box.appendChild(lockCard);

    var teaching = el('div', 'card card--pad');
    teaching.style.marginTop = '1.2rem';
    teaching.appendChild(el('h3', null, 'Teaching'));
    teaching.appendChild(stepper('trialsPerSession', 'Questions per session', 'Shorter sessions more often beat one long session. Six is plenty for many learners.', 4, 20, 2, ''));
    teaching.appendChild(stepper('sessionsPerDay', 'Sessions a day', 'When this many are done, the end-of-game screen says so and suggests stopping. Stopping while it is still going well is what keeps a child willing to start again.', 1, 8, 1, ''));
    teaching.appendChild(stepper('promptDelaySec', 'Seconds before a prompt appears', 'Give real thinking time. Prompting too early teaches a child to wait for help instead of trying.', 2, 12, 1, 's'));
    teaching.appendChild(stepper('tokenGoal', 'Stars needed for a reward', 'Start dense (3) and thin it out as independence grows — that is how the skill survives outside the app.', 1, 10, 1, ''));
    box.appendChild(teaching);

    var reward = el('div', 'card card--pad');
    reward.style.marginTop = '1.2rem';
    reward.appendChild(el('h3', null, 'What are we working for?'));
    reward.appendChild(el('p', 'muted', 'Let the child choose this. Choosing a reinforcer is itself a communication skill worth teaching.'));
    var picker = el('div', 'avatar-picker');
    ['balloon', 'teddy', 'music', 'cookie', 'ball', 'train', 'bubbles', 'rainbow'].forEach(function (r) {
      var b = el('button', null);
      b.innerHTML = w.ART.svg(r);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(s.reinforcer === r));
      b.setAttribute('aria-label', 'Reward: ' + r);
      b.addEventListener('click', function () {
        s.reinforcer = r;
        STORE.commit();
        Array.prototype.forEach.call(picker.children, function (c) { c.setAttribute('aria-pressed', String(c === b)); });
      });
      picker.appendChild(b);
    });
    reward.appendChild(picker);
    box.appendChild(reward);

    /* ---- voice ---- */
    var voiceCard = el('div', 'card card--pad');
    voiceCard.style.marginTop = '1.2rem';
    voiceCard.appendChild(el('h3', null, 'Voice'));
    voiceCard.appendChild(el('p', 'muted', 'SmartTeach picks the warmest, most natural voice your device has. If it sounds robotic, your device has not downloaded a natural voice yet — choose a different one here, or see the note underneath.'));

    var voiceRow = el('div', 'setting-row');
    var voiceText = el('div', 'setting-row__text');
    voiceText.innerHTML = '<b>Reading voice</b><span>Finding voices…</span>';
    var voiceNote = voiceText.querySelector('span');
    voiceRow.appendChild(voiceText);

    var select = el('select');
    select.style.minWidth = '240px';
    select.setAttribute('aria-label', 'Reading voice');
    voiceRow.appendChild(select);

    var hear = el('button', 'btn btn--ghost', 'Hear this voice');
    hear.type = 'button';
    hear.addEventListener('click', function () {
      var list = w.SOUND.voices();
      var v = list.filter(function (x) { return x.voiceURI === select.value; })[0] || null;
      w.SOUND.setEnabled(true);
      w.SOUND.say('Hello! I am going to help you learn today. Can you find the red one?', { voice: v });
    });
    voiceRow.appendChild(hear);
    voiceCard.appendChild(voiceRow);

    function fillVoices() {
      /* This can fire a second after the panel was built, or after it has
         been replaced. Writing to a detached node is harmless; a null lookup
         is not, which is why this holds a reference rather than an id. */
      if (!voiceNote) return;
      var list = w.SOUND.voices();
      select.innerHTML = '';
      if (!list.length) {
        var o = el('option', null, 'No speech voices on this device');
        select.appendChild(o);
        voiceNote.textContent = 'This device has no speech engine available.';
        return;
      }
      var auto = el('option', null, 'Best available (recommended)');
      auto.value = '';
      select.appendChild(auto);
      list.forEach(function (v) {
        var o = el('option', null, v.name + (w.SOUND.isNatural(v) ? '  ✨ natural' : ''));
        o.value = v.voiceURI;
        select.appendChild(o);
      });
      select.value = s.voiceURI || '';
      var chosen = w.SOUND.currentVoice();
      voiceNote.textContent = chosen
        ? 'Currently using ' + chosen.name + (w.SOUND.isNatural(chosen) ? ' — a natural neural voice.' : ' — this is one of the older robotic voices. Voices marked ✨ sound much better.')
        : 'No voice selected.';
    }
    select.addEventListener('change', function () {
      s.voiceURI = select.value || null;
      STORE.commit();
      A.applySettings();
      fillVoices();
      w.SOUND.say('That is better. Let us keep going.');
    });
    w.SOUND.onVoicesReady(fillVoices);

    var tip = el('p', 'muted');
    tip.innerHTML = '<b>To get the best voice on Windows:</b> open Settings → Time &amp; language → Speech → Manage voices, and add an English voice marked <em>Natural</em> (Aria, Jenny, Sonia or Libby). On an iPad, Settings → Accessibility → Spoken Content → Voices → English, and download a Premium or Enhanced voice. SmartTeach will pick it up automatically.';
    voiceCard.appendChild(tip);
    box.appendChild(voiceCard);

    var access = el('div', 'card card--pad');
    access.style.marginTop = '1.2rem';
    access.appendChild(el('h3', null, 'Access &amp; sensory'));
    access.appendChild(toggle('audio', 'Speak instructions and praise', 'Turn off in a quiet classroom, or where sound is distressing.'));
    access.appendChild(toggle('bigTargets', 'Bigger targets, fewer at a time', 'Caps every level at three choices and enlarges them. For motor difficulty or low vision.'));
    access.appendChild(toggle('reduceMotion', 'Reduce movement', 'Removes the celebration animation and transitions.'));
    access.appendChild(toggle('switchAccess', 'Switch access (scanning)', 'Highlights each choice in turn. Press space or enter — or a connected switch — to select.'));
    access.appendChild(stepper('scanSpeedSec', 'Scan speed', 'How long each choice stays highlighted during scanning.', 1, 6, 1, 's'));
    box.appendChild(access);

    var dataWrap = el("div");
    dataWrap.style.marginTop = "1.2rem";
    dataWrap.appendChild(el("h2", null, "Data and backup"));
    dataWrap.appendChild(dataPanel(p));
    box.appendChild(dataWrap);

    return box;
  }


  /* Set or change the four-digit parent code. Asks twice, so a mistyped code
     cannot lock the adult out of their own reports. */
  function setPinDialog() {
    var first = '', second = '', stage = 1;
    var body = el('div');
    body.appendChild(el('h2', null, STORE.hasPin() ? 'Change the parent code' : 'Set a parent code'));
    var prompt = el('p', 'muted', 'Choose four digits.');
    body.appendChild(prompt);
    var display = el('div', 'gate-display');
    display.setAttribute('aria-live', 'polite');
    body.appendChild(display);

    function repaint() {
      var v = stage === 1 ? first : second;
      display.textContent = v.replace(/./g, '\u2022');
    }

    var pad = el('div', 'keypad');
    ['1','2','3','4','5','6','7','8','9','\u2190','0','\u2713'].forEach(function (k) {
      var b = el('button', null, k);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (k === '\u2190') {
          if (stage === 1) first = first.slice(0, -1); else second = second.slice(0, -1);
          display.removeAttribute('data-bad');
          repaint();
          return;
        }
        if (k === '\u2713') {
          if (stage === 1) {
            if (first.length < 4) { display.setAttribute('data-bad', 'true'); display.textContent = 'Four digits'; return; }
            stage = 2;
            prompt.textContent = 'Enter the same four digits again.';
            display.removeAttribute('data-bad');
            repaint();
            return;
          }
          if (second !== first) {
            second = '';
            display.setAttribute('data-bad', 'true');
            display.textContent = 'Did not match';
            return;
          }
          STORE.setPin(first);
          A.closeModal();
          render();
          return;
        }
        if (stage === 1) { if (first.length < 8) first += k; }
        else { if (second.length < 8) second += k; }
        display.removeAttribute('data-bad');
        repaint();
      });
      pad.appendChild(b);
    });
    body.appendChild(pad);

    var cancel = el('button', 'btn btn--ghost', 'Cancel');
    cancel.type = 'button';
    cancel.style.marginTop = '1rem';
    cancel.style.width = '100%';
    cancel.addEventListener('click', A.closeModal);
    body.appendChild(cancel);

    A.openModal(body);
  }

  /* ====================================================================
     5. Data
     ==================================================================== */
  function dataPanel(p) {
    var box = el('div');

    var exportCard = el('div', 'card card--pad');
    exportCard.appendChild(el('h3', null, 'Export'));
    exportCard.appendChild(el('p', 'muted', 'Everything is stored on this device. Export before changing tablets, and to hand data to a colleague or attach it to a review.'));
    var row = el('div', 'btn-row');

    var csv = el('button', 'btn btn--primary', 'Download session data (CSV)');
    csv.type = 'button';
    csv.addEventListener('click', function () { downloadCsv(p); });
    row.appendChild(csv);

    var json = el('button', 'btn btn--ghost', 'Download full backup (JSON)');
    json.type = 'button';
    json.addEventListener('click', function () {
      download('smartteach-backup-' + today() + '.json', STORE.exportJson(), 'application/json');
    });
    row.appendChild(json);
    exportCard.appendChild(row);
    box.appendChild(exportCard);

    var importCard = el('div', 'card card--pad');
    importCard.style.marginTop = '1.2rem';
    importCard.appendChild(el('h3', null, 'Restore a backup'));
    importCard.appendChild(el('p', 'muted', 'This replaces everything currently on this device.'));
    var file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.addEventListener('change', function () {
      var f = file.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          STORE.importJson(String(reader.result));
          A.applySettings();
          A.renderLearnerChip();
          render();
          alert('Backup restored.');
        } catch (e) { alert(e.message || 'That file could not be read.'); }
      };
      reader.readAsText(f);
    });
    importCard.appendChild(file);
    box.appendChild(importCard);

    var privacy = el('div', 'card card--pad');
    privacy.style.marginTop = '1.2rem';
    privacy.appendChild(el('h3', null, 'What is stored'));
    var ul = el('ul');
    [
      'The learner’s chosen name or initials and picture.',
      'Which level they are on for each skill, and every session score.',
      'A trial-by-trial record: what was asked, what they touched, whether a prompt was in force, and how long it took.',
      'Nothing else. No date of birth, no diagnosis, no address, no contact details.',
      'None of it is sent anywhere. There is no account and no server — it is in this browser’s storage on this device.'
    ].forEach(function (t) { ul.appendChild(el('li', null, t)); });
    privacy.appendChild(ul);
    box.appendChild(privacy);

    var danger = el('div', 'card card--pad');
    danger.style.marginTop = '1.2rem';
    danger.appendChild(el('h3', null, 'Remove this learner'));
    danger.appendChild(el('p', 'muted', 'Permanently deletes ' + esc(p.name) + ' and all of their records from this device. Export first if you might need the data.'));
    var del = el('button', 'btn btn--danger', 'Delete ' + p.name);
    del.type = 'button';
    del.addEventListener('click', function () {
      if (!w.confirm('Delete ' + p.name + ' and all their records? This cannot be undone.')) return;
      STORE.removeProfile(p.id);
      A.lockAdult();
      A.renderWelcome();
      A.renderLearnerChip();
      A.show('welcome');
    });
    danger.appendChild(del);
    box.appendChild(danger);

    return box;
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  /* Saving a file works two different ways depending on where this is running.
     Opened from a folder it is an ordinary browser download. Opened inside a
     shared link the page is sandboxed and a plain download link does nothing,
     so the host has to hand the file over on the viewer's say-so. */
  function download(name, text, type) {
    var claude = w.claude;
    if (claude && typeof claude.use === 'function') {
      claude.use('downloads').then(function (dl) {
        if (!dl) return browserDownload(name, text, type);
        dl.save({ filename: name, data: text }).catch(function (err) {
          var code = err && err.code;
          /* csv is not always permitted in a shared view — plain text carries
             the same content and always is */
          if (code === 'extension_not_enabled' && /\.csv$/i.test(name)) {
            return dl.save({ filename: name.replace(/\.csv$/i, '.txt'), data: text })
              .catch(function () { saveFailed(); });
          }
          if (code === 'declined' || code === 'rate_limited') return;   // the viewer's choice
          browserDownload(name, text, type);
        });
      }).catch(function () { browserDownload(name, text, type); });
      return;
    }
    browserDownload(name, text, type);
  }

  function browserDownload(name, text, type) {
    try {
      var blob = new Blob([text], { type: type || 'text/plain' });
      var url = URL.createObjectURL(blob);
      var a = d.createElement('a');
      a.href = url;
      a.download = name;
      d.body.appendChild(a);
      a.click();
      d.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) { saveFailed(); }
  }

  function saveFailed() {
    w.alert('This browser would not let the page save a file. Open SmartTeach from the downloaded file rather than a shared link, and the export will work.');
  }

  function downloadCsv(p) {
    var head = ['datetime', 'learner', 'strand', 'skill', 'goal', 'common_core', 'level', 'item', 'correct', 'prompt_level', 'attempts', 'seconds'];
    var lines = [head.join(',')];
    (p.log || []).forEach(function (r) {
      if (r.type === 'break') return;
      var skill = C.skill(r.skill);
      if (!skill) return;
      lines.push([
        new Date(r.at).toISOString(),
        q(p.name),
        q(C.strand(skill.strand).name),
        q(skill.name),
        q(skill.goal),
        q(skill.cc.map(function (c) { return c.code; }).join(' ')),
        r.level,
        q(r.item),
        r.correct ? 1 : 0,
        r.prompt,
        r.attempts || 1,
        ((r.latencyMs || 0) / 1000).toFixed(1)
      ].join(','));
    });
    download('smartteach-' + p.name.replace(/\W+/g, '-').toLowerCase() + '-' + today() + '.csv', lines.join('\n'), 'text/csv');
  }

  function q(v) {
    var s = String(v == null ? '' : v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  w.GROWNUP = { open: open, render: render };
})(window, document);
