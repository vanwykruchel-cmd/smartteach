/* ==========================================================================
   SmartTeach — Starting Point Check
   A criterion-referenced profile of what a child can currently do, run at
   intake and again about a month later so the change is visible.

   WHAT THIS IS
     A structured set of probes. For each skill it climbs step by step until
     the child stops succeeding, and reports the highest step they held.
     Probes give no prompts, no error correction and no rewards, because a
     score collected under prompting describes the prompt, not the child.

   WHAT THIS IS NOT
     It is not a standardised or norm-referenced test. It produces no age
     equivalents, no percentiles and no standard scores, and it cannot
     diagnose anything or establish eligibility for services. It describes
     performance on these specific tasks and nothing beyond them. That
     wording appears on the report itself, not just in this comment.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.CURRICULUM, STORE = w.STORE, PLAY = w.PLAY;

  /* Order matters: start with the least demanding tasks so the child has a
     run of success before anything hard arrives. */
  var ORDER = [
    'aac-request',
    'color-match', 'color-receptive', 'color-pattern',
    'count-objects', 'numeral-id', 'quantity-match', 'number-order', 'add-within-5',
    'letter-id', 'initial-sound', 'sight-words', 'word-picture'
  ];

  function uid() { return 'chk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function ensure(p) {
    if (!p.checks) p.checks = [];
    return p.checks;
  }

  /* ---------------- lifecycle ---------------- */
  function begin(profile, label) {
    ensure(profile);
    var check = {
      id: uid(),
      label: label || defaultLabel(profile),
      startedAt: Date.now(),
      completedAt: null,
      order: ORDER.slice(),
      index: 0,
      results: {}
    };
    profile.checks.push(check);
    STORE.commit();
    return check;
  }

  function defaultLabel(profile) {
    var n = (profile.checks || []).length;
    if (n === 0) return 'Starting point';
    if (n === 1) return 'One month on';
    return 'Check ' + (n + 1);
  }

  function inProgress(profile) {
    var list = ensure(profile);
    for (var i = list.length - 1; i >= 0; i--) if (!list[i].completedAt) return list[i];
    return null;
  }

  function completed(profile) {
    return ensure(profile).filter(function (c) { return c.completedAt; });
  }

  function latest(profile) {
    var done = completed(profile);
    return done.length ? done[done.length - 1] : null;
  }

  function nextSkill(check) {
    while (check.index < check.order.length && check.results[check.order[check.index]]) check.index++;
    return check.index < check.order.length ? check.order[check.index] : null;
  }

  function remaining(check) {
    return check.order.filter(function (id) { return !check.results[id]; }).length;
  }

  /* Run one skill's probe. The caller supplies the host element. */
  function runSkill(profile, check, skillId, host, onDone, onExit) {
    PLAY.start(skillId, host, {
      onExit: onExit,
      onDone: function (result) {
        check.results[skillId] = result;
        check.index++;
        if (!remaining(check)) {
          check.completedAt = Date.now();
        }
        STORE.commit();
        onDone(result, check);
      }
    }, { mode: 'probe', startLevel: 1, blockSize: 3, passMark: 2, maxTrials: 18 });
  }

  function abandon(profile, check) {
    profile.checks = ensure(profile).filter(function (c) { return c.id !== check.id; });
    STORE.commit();
  }

  /* ---------------- reading the result ---------------- */

  /* A single skill's outcome, in words. */
  function describeSkill(skillId, result) {
    var skill = C.skill(skillId);
    if (!result) return { skill: skill, reached: null, text: 'Not checked.', pct: 0 };
    if (!result.ceiling) {
      return {
        skill: skill, reached: 0, top: skill.levels.length, pct: 0,
        text: 'Not yet — did not hold the first step on this check. This is where teaching starts.',
        can: null,
        next: C.canDo(skill, 1)
      };
    }
    return {
      skill: skill,
      reached: result.ceiling,
      top: skill.levels.length,
      pct: Math.round((result.ceiling / skill.levels.length) * 100),
      text: 'Held step ' + result.ceiling + ' of ' + skill.levels.length + '.',
      can: C.canDo(skill, result.ceiling),
      next: result.ceiling < skill.levels.length ? C.canDo(skill, result.ceiling + 1) : null
    };
  }

  /* Roll the skills up into the five reporting domains. */
  function summarise(check) {
    var domains = C.DOMAINS.map(function (dom) {
      var skills = C.skillsInDomain(dom.id);
      var rows = skills.map(function (s) { return describeSkill(s.id, check.results[s.id]); });
      var checked = rows.filter(function (r) { return r.reached !== null; });
      var pct = checked.length
        ? Math.round(checked.reduce(function (a, r) { return a + r.pct; }, 0) / checked.length)
        : 0;
      var canDoList = rows.filter(function (r) { return r.can; }).map(function (r) { return r.can; });
      var nextList = rows.filter(function (r) { return r.next; }).map(function (r) { return r.next; });
      return {
        domain: dom,
        rows: rows,
        checked: checked.length,
        total: skills.length,
        pct: pct,
        canDo: canDoList,
        next: nextList,
        band: band(pct, checked.length)
      };
    });

    var allRows = [];
    domains.forEach(function (d) { allRows = allRows.concat(d.rows); });
    var trials = 0, correct = 0;
    Object.keys(check.results).forEach(function (k) {
      trials += check.results[k].trials || 0;
      correct += check.results[k].correct || 0;
    });

    return {
      check: check,
      domains: domains,
      totals: {
        skillsChecked: Object.keys(check.results).length,
        skillsTotal: check.order.length,
        trials: trials,
        correct: correct,
        minutes: Math.round(Object.keys(check.results).reduce(function (a, k) {
          return a + (check.results[k].durationMs || 0);
        }, 0) / 60000)
      },
      strengths: allRows.filter(function (r) { return r.reached && r.pct >= 65; })
                        .sort(function (a, b) { return b.pct - a.pct; }).slice(0, 4),
      priorities: allRows.filter(function (r) { return r.reached !== null && r.pct < 50; })
                         .sort(function (a, b) { return a.pct - b.pct; }).slice(0, 5)
    };
  }

  /* Descriptive bands. Deliberately not scores — they say what to do next. */
  function band(pct, checked) {
    if (!checked) return { id: 'unchecked', label: 'Not checked', tone: '' };
    if (pct === 0) return { id: 'start', label: 'Starting out', tone: 'warn' };
    if (pct < 35) return { id: 'early', label: 'Early skills', tone: 'warn' };
    if (pct < 65) return { id: 'building', label: 'Building', tone: '' };
    if (pct < 90) return { id: 'secure', label: 'Mostly secure', tone: 'good' };
    return { id: 'strong', label: 'Secure', tone: 'good' };
  }

  /* ---------------- comparing two checks ---------------- */
  function compare(before, after) {
    var a = summarise(before), b = summarise(after);
    var days = Math.round((after.completedAt - before.completedAt) / 86400000);

    var domains = b.domains.map(function (bd, i) {
      var ad = a.domains[i];
      return {
        domain: bd.domain,
        from: ad.pct, to: bd.pct, change: bd.pct - ad.pct,
        fromBand: ad.band, toBand: bd.band,
        comparable: ad.checked > 0 && bd.checked > 0
      };
    });

    var moved = [];
    C.SKILLS.forEach(function (skill) {
      var r1 = before.results[skill.id], r2 = after.results[skill.id];
      if (!r1 || !r2) return;
      var d = (r2.ceiling || 0) - (r1.ceiling || 0);
      if (d !== 0) moved.push({ skill: skill, from: r1.ceiling || 0, to: r2.ceiling || 0, change: d });
    });
    moved.sort(function (x, y) { return y.change - x.change; });

    return {
      before: a, after: b, days: days,
      domains: domains,
      gained: moved.filter(function (m) { return m.change > 0; }),
      lost: moved.filter(function (m) { return m.change < 0; }),
      headline: compareHeadline(moved, days)
    };
  }

  function compareHeadline(moved, days) {
    var up = moved.filter(function (m) { return m.change > 0; });
    var down = moved.filter(function (m) { return m.change < 0; });
    if (!moved.length) return 'No change in level on any skill over ' + days + ' days.';
    if (up.length && !down.length) {
      return 'Moved up in ' + up.length + ' skill' + (up.length === 1 ? '' : 's') + ' over ' + days + ' days, and did not go backwards anywhere.';
    }
    if (up.length && down.length) {
      return 'Moved up in ' + up.length + ' skill' + (up.length === 1 ? '' : 's') + ' and back in ' + down.length + ' over ' + days + ' days.';
    }
    return 'Stepped back in ' + down.length + ' skill' + (down.length === 1 ? '' : 's') + ' over ' + days + ' days. Worth checking whether something changed — illness, medication, sleep, or a break from practice.';
  }

  /* ---------------- applying the result to teaching ---------------- */

  /* Set every skill's starting level from the check, so practice begins where
     the child actually is rather than at level 1 across the board. */
  function applyToLevels(profile, check) {
    var changed = 0;
    Object.keys(check.results).forEach(function (skillId) {
      var r = check.results[skillId];
      var rec = STORE.skillRecord(profile, skillId);
      /* Teach one step below the ceiling: the level they held is the one they
         can already do, so the instructional level is the next one up — but
         never start above what they demonstrated. */
      var target = Math.max(1, r.ceiling || 1);
      if (rec.level !== target) { rec.level = target; changed++; }
      rec.fromCheck = check.id;
    });
    STORE.commit();
    return changed;
  }

  /* The standard wording. Used verbatim on screen and in the printout. */
  var DISCLAIMER =
    'This is a criterion-referenced check: it describes what this child did on these ' +
    'particular tasks, in this app, on these days. It is not a standardised test. It gives ' +
    'no age equivalents, percentiles or standard scores, it cannot diagnose anything, and it ' +
    'cannot establish eligibility for services or placement. Use it as one piece of evidence ' +
    'alongside a proper evaluation by a qualified professional — never instead of one.';

  w.ASSESS = {
    ORDER: ORDER,
    begin: begin,
    inProgress: inProgress,
    completed: completed,
    latest: latest,
    nextSkill: nextSkill,
    remaining: remaining,
    runSkill: runSkill,
    abandon: abandon,
    describeSkill: describeSkill,
    summarise: summarise,
    compare: compare,
    applyToLevels: applyToLevels,
    DISCLAIMER: DISCLAIMER
  };
})(window);
