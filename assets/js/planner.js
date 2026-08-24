/* ==========================================================================
   SmartTeach — weekly review and next-week planner
   This is the part that makes the program personalised rather than merely
   adaptive. Once a week it reads every trial the child produced, works out
   what actually happened, and writes next week's teaching plan:
     · which skills to work on, in what order, at what level
     · which specific items to drill (the letters, numbers or colours that are
       actually being confused — not a generic "practise letters")
     · what to change about how the app behaves for this child
   The plan is then loaded by the app and drives what the child is given.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.CURRICULUM;
  var DAY = 86400000;

  /* ---------- dates ---------- */
  function startOfDay(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStart(ts) {
    var d = new Date(startOfDay(ts));
    var day = (d.getDay() + 6) % 7;          // Monday = 0
    return d.getTime() - day * DAY;
  }
  function weekKey(ts) {
    var d = new Date(weekStart(ts));
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function pretty(ts) {
    return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }

  /* ---------- helpers ---------- */
  function pct(x) { return Math.round((x || 0) * 100); }
  function mean(arr) { return arr.length ? arr.reduce(function (a, b) { return a + b; }, 0) / arr.length : 0; }

  /* Human names for the items we drill, so the report reads like English */
  function itemLabel(skill, item) {
    switch (skill.pool) {
      case 'colorMatch': case 'colorName': case 'colorPattern': return item;
      case 'letterName': case 'initialSound': return 'the letter ' + item;
      case 'numeralName': case 'count': case 'quantity': case 'addition': case 'numberOrder': return 'the number ' + item;
      case 'sightWord': case 'wordPicture': return '"' + item + '"';
      case 'aac': return item;
      default: return item;
    }
  }

  /* ====================================================================
     1. Analyse a window of trials
     ==================================================================== */
  /* `rows` is this week — it drives the headline numbers.
     `itemRows` is a longer tail of the same skill, because an error pattern on
     a single letter needs more than one week of data to be real. With 26
     letters in the pool, a week might only present "B" twice. */
  function analyseSkill(skill, rows, rec, itemRows) {
    var trials = rows.length;
    var correct = 0, independent = 0, atLevel = 0, attempts = [], latency = [];
    var byItem = {};

    rows.forEach(function (r) {
      if (r.correct) correct++;
      if (r.correct && r.prompt === 'independent') independent++;
      if (r.atLevel) atLevel++;
      attempts.push(r.attempts || 1);
      if (r.latencyMs) latency.push(r.latencyMs);
    });

    (itemRows && itemRows.length ? itemRows : rows).forEach(function (r) {
      var k = String(r.item);
      if (!byItem[k]) byItem[k] = { item: k, n: 0, ok: 0, ind: 0, lvl: 0 };
      byItem[k].n++;
      if (r.correct) byItem[k].ok++;
      if (r.correct && r.prompt === 'independent') byItem[k].ind++;
      if (r.atLevel) byItem[k].lvl++;
    });

    var items = Object.keys(byItem).map(function (k) {
      var it = byItem[k];
      it.accuracy = it.n ? it.ok / it.n : 0;
      it.independence = it.n ? it.ind / it.n : 0;
      it.mastery = it.n ? it.lvl / it.n : 0;
      it.label = itemLabel(skill, it.item);
      return it;
    });

    /* An item is "weak" when the child needed more help than the level asks on
       most presentations of it. Three presentations is the comfortable
       threshold, but an item missed on every single appearance is already a
       signal worth acting on — with 26 letters in the pool, waiting for three
       clean presentations of "B" can take a fortnight. */
    var weak = items.filter(function (i) {
      return (i.n >= 3 && i.mastery < 0.6) || (i.n >= 2 && i.mastery === 0);
    }).sort(function (a, b) {
      if (a.mastery !== b.mastery) return a.mastery - b.mastery;
      return b.n - a.n;
    });
    var strong = items.filter(function (i) { return i.n >= 3 && i.mastery >= 0.9; });

    /* did independence improve across the window? */
    var half = Math.floor(rows.length / 2);
    var firstHalf = rows.slice(0, half), secondHalf = rows.slice(half);
    function ind(list) {
      if (!list.length) return 0;
      var n = 0;
      list.forEach(function (r) { if (r.atLevel) n++; });
      return n / list.length;
    }
    var trend = rows.length >= 6 ? ind(secondHalf) - ind(firstHalf) : 0;

    var sessionsThisWindow = (rec.sessions || []).filter(function (s) {
      return s.at >= rows[0].at - 1000;
    });
    var levelStart = sessionsThisWindow.length ? sessionsThisWindow[0].level : rec.level;

    var out = {
      skillId: skill.id,
      trials: trials,
      accuracy: trials ? correct / trials : 0,
      independence: trials ? independent / trials : 0,
      mastery: trials ? atLevel / trials : 0,
      avgAttempts: mean(attempts),
      avgLatencySec: latency.length ? mean(latency) / 1000 : 0,
      levelStart: levelStart,
      levelEnd: rec.level,
      topLevel: skill.levels.length,
      sessions: sessionsThisWindow.length,
      weakItems: weak.slice(0, 6),
      strongItems: strong.slice(0, 8),
      trend: trend
    };
    out.state = classify(out, rec);
    return out;
  }

  function classify(a, rec) {
    if (!a.trials) return 'untouched';
    if (a.levelEnd >= a.topLevel && a.independence >= 0.85) return 'mastered';
    if (a.levelEnd > a.levelStart) return 'advancing';
    if (a.levelEnd < a.levelStart) return 'regressed';
    if (a.accuracy < 0.5) return 'struggling';
    var sameLevel = (rec.sessions || []).filter(function (s) { return s.level === a.levelEnd; }).length;
    if (sameLevel >= 3 && a.mastery < 0.8) return 'stalled';
    return 'steady';
  }

  var STATE_TEXT = {
    mastered:   { chip: 'Mastered',    tone: 'good', line: 'Held the top level with high independence.' },
    advancing:  { chip: 'Moved up',    tone: 'good', line: 'Met the criterion and moved up a level.' },
    steady:     { chip: 'On track',    tone: '',     line: 'Working steadily at this level.' },
    stalled:    { chip: 'Stuck',       tone: 'warn', line: 'Three or more sessions at the same level without meeting criterion.' },
    struggling: { chip: 'Too hard',    tone: 'warn', line: 'Accuracy under 50% — the step is too big right now.' },
    regressed:  { chip: 'Stepped back',tone: 'warn', line: 'Dropped a level so the work stays successful.' },
    untouched:  { chip: 'Not started', tone: '',     line: 'No practice recorded this week.' }
  };

  function analyse(profile, fromTs, toTs) {
    var rows = (profile.log || []).filter(function (r) {
      return r.at >= fromTs && r.at < toTs && r.type !== 'break';
    });
    var breaks = (profile.log || []).filter(function (r) {
      return r.at >= fromTs && r.at < toTs && r.type === 'break';
    }).length;

    var bySkill = {};
    rows.forEach(function (r) { (bySkill[r.skill] = bySkill[r.skill] || []).push(r); });

    /* A longer tail per skill, for item-level pattern detection only. */
    var ITEM_WINDOW = 150;
    var itemsBySkill = {};
    (profile.log || []).forEach(function (r) {
      if (r.type === 'break' || r.at >= toTs) return;
      (itemsBySkill[r.skill] = itemsBySkill[r.skill] || []).push(r);
    });
    Object.keys(itemsBySkill).forEach(function (k) {
      itemsBySkill[k] = itemsBySkill[k].slice(-ITEM_WINDOW);
    });

    var perSkill = C.SKILLS.map(function (skill) {
      var rec = profile.skills[skill.id] || { level: 1, sessions: [] };
      var srows = bySkill[skill.id] || [];
      if (!srows.length) {
        return {
          skillId: skill.id, trials: 0, accuracy: 0, independence: 0, mastery: 0, avgAttempts: 0,
          avgLatencySec: 0, levelStart: rec.level, levelEnd: rec.level,
          topLevel: skill.levels.length, sessions: 0, weakItems: [], strongItems: [],
          trend: 0, state: 'untouched'
        };
      }
      return analyseSkill(skill, srows, rec, itemsBySkill[skill.id]);
    });

    var touched = perSkill.filter(function (s) { return s.trials > 0; });
    var totalTrials = rows.length;
    var totalIndependent = rows.filter(function (r) { return r.correct && r.prompt === 'independent'; }).length;
    var totalAtLevel = rows.filter(function (r) { return r.atLevel; }).length;
    var days = {};
    rows.forEach(function (r) { days[startOfDay(r.at)] = true; });
    var minutes = Math.round(rows.reduce(function (a, r) { return a + (r.latencyMs || 0); }, 0) / 60000);

    var report = {
      weekOf: weekKey(fromTs),
      from: fromTs,
      to: toTs,
      label: pretty(fromTs) + ' – ' + pretty(toTs - DAY),
      totals: {
        trials: totalTrials,
        sessions: touched.reduce(function (a, s) { return a + s.sessions; }, 0),
        daysPractised: Object.keys(days).length,
        independence: totalTrials ? totalIndependent / totalTrials : 0,
        mastery: totalTrials ? totalAtLevel / totalTrials : 0,
        activeMinutes: minutes,
        breaks: breaks
      },
      perSkill: perSkill,
      wins: [],
      concerns: []
    };

    /* headlines a human would actually write */
    perSkill.forEach(function (s) {
      var skill = C.skill(s.skillId);
      if (s.state === 'advancing') report.wins.push(skill.name + ' moved up to level ' + s.levelEnd + ' of ' + s.topLevel + '.');
      if (s.state === 'mastered') report.wins.push(skill.name + ' is mastered — ' + pct(s.independence) + '% independent at the top level.');
      if (s.trend >= 0.25 && s.trials >= 8) report.wins.push(skill.name + ' improved noticeably within the week (independence up ' + pct(s.trend) + ' points).');
      if (s.state === 'stalled') report.concerns.push(skill.name + ' has stayed at level ' + s.levelEnd + ' for several sessions.');
      if (s.state === 'struggling') report.concerns.push(skill.name + ' is running under 50% accuracy — currently too hard.');
      /* Even one item the child reliably misses is worth naming — that is the
         difference between "practise letters" and "practise B and D". */
      if (s.weakItems.length >= 1) {
        report.concerns.push(skill.name + ': consistent errors on ' + s.weakItems.slice(0, 4).map(function (i) { return i.label; }).join(', ') + '.');
      }
    });
    if (report.totals.daysPractised && report.totals.daysPractised < 3) {
      report.concerns.push('Practice happened on ' + report.totals.daysPractised + ' day' + (report.totals.daysPractised === 1 ? '' : 's') + ' — short daily sessions produce better retention than one long one.');
    }
    return report;
  }

  /* ====================================================================
     2. Turn the analysis into next week's plan
     ==================================================================== */
  var PRIORITY = { struggling: 0, regressed: 1, stalled: 2, advancing: 3, steady: 4, untouched: 5, mastered: 6 };

  function makePlan(profile, report, forWeekTs) {
    var settings = profile.settings;
    var focus = [];
    var maintenance = [];
    var advice = [];

    var ranked = report.perSkill.slice().sort(function (a, b) {
      var d = PRIORITY[a.state] - PRIORITY[b.state];
      if (d) return d;
      return a.independence - b.independence;
    });

    ranked.forEach(function (s) {
      var skill = C.skill(s.skillId);
      var rec = profile.skills[s.skillId] || { level: 1, sessions: [] };
      var entry = {
        skillId: skill.id,
        name: skill.name,
        strand: skill.strand,
        level: rec.level,
        state: s.state,
        focusItems: s.weakItems.map(function (i) { return i.item; }),
        focusLabels: s.weakItems.map(function (i) { return i.label; }),
        trialsPerSession: settings.trialsPerSession,
        sessionsTarget: 3,
        action: '',
        why: ''
      };

      if (s.state === 'struggling') {
        entry.level = Math.max(1, rec.level - 1);
        entry.trialsPerSession = Math.max(6, Math.round(settings.trialsPerSession * 0.7));
        entry.sessionsTarget = 4;
        entry.action = 'Drop to level ' + entry.level + ' and shorten the sessions.';
        entry.why = 'Accuracy was ' + pct(s.accuracy) + '%. Below about 70% the child is practising errors, not learning. A successful level rebuilds momentum.';
      } else if (s.state === 'regressed') {
        entry.sessionsTarget = 4;
        entry.action = 'Consolidate at level ' + entry.level + ' before trying to move up again.';
        entry.why = 'The step back was automatic. Four solid sessions here should re-establish the criterion.';
      } else if (s.state === 'stalled') {
        entry.sessionsTarget = 4;
        entry.action = entry.focusItems.length
          ? 'Stay at level ' + entry.level + ', but target ' + entry.focusLabels.slice(0, 3).join(', ') + ' specifically.'
          : 'Stay at level ' + entry.level + ' and lengthen the prompt delay to give more thinking time.';
        entry.why = entry.focusItems.length
          ? 'The overall score hides the pattern: a small number of items are carrying nearly all the errors. Drilling those directly is faster than more general practice.'
          : 'Independence is close but not at criterion. More response time often converts prompted correct answers into independent ones.';
      } else if (s.state === 'advancing') {
        entry.sessionsTarget = 3;
        entry.action = 'Continue at the new level ' + entry.level + '.';
        entry.why = 'Criterion was met twice. Expect a dip in the first session or two at the new level — that is normal and not a reason to step back.';
      } else if (s.state === 'untouched') {
        entry.sessionsTarget = 2;
        entry.action = 'Introduce this week — two short sessions at level ' + entry.level + '.';
        entry.why = 'Not practised last week. The first level keeps the choice easy and highlights the answer, so the opening session is about learning the routine rather than being tested — but the child is still choosing between two things.';
      } else if (s.state === 'mastered') {
        entry.sessionsTarget = 1;
        entry.action = 'Maintenance only — one session to keep it fresh.';
        entry.why = 'Mastered skills still need occasional practice to hold. One session a week is enough.';
        maintenance.push(entry);
        return;
      } else {
        entry.sessionsTarget = 3;
        entry.action = entry.focusItems.length
          ? 'Keep going at level ' + entry.level + ', with extra work on ' + entry.focusLabels.slice(0, 2).join(' and ') + '.'
          : 'Keep going at level ' + entry.level + '.';
        entry.why = 'Progressing normally — meeting what this level asks on ' + pct(s.mastery) + '% of questions. Criterion to move up is ' + pct(C.MASTERY.accuracyToAdvance) + '% across ' + C.MASTERY.sessionsToAdvance + ' sessions.';
      }
      focus.push(entry);
    });

    focus = focus.slice(0, 5);

    /* ---- how the app itself should behave differently ---- */
    var touched = report.perSkill.filter(function (s) { return s.trials > 0; });
    var avgAttempts = mean(touched.map(function (s) { return s.avgAttempts; }));
    var avgLatency = mean(touched.map(function (s) { return s.avgLatencySec; }).filter(Boolean));

    if (touched.length && avgAttempts > 1.6 && settings.promptDelaySec < 8) {
      advice.push({
        key: 'promptDelaySec', from: settings.promptDelaySec, to: Math.min(8, settings.promptDelaySec + 2),
        label: 'Wait longer before prompting',
        why: 'Averaging ' + avgAttempts.toFixed(1) + ' attempts per question. Many learners answer correctly with more time — prompting early teaches them to wait for help instead.'
      });
    }
    if (touched.length && avgLatency > 12 && settings.trialsPerSession > 6) {
      advice.push({
        key: 'trialsPerSession', from: settings.trialsPerSession, to: Math.max(6, settings.trialsPerSession - 2),
        label: 'Shorten each session',
        why: 'Responses averaged ' + avgLatency.toFixed(0) + ' seconds, which usually means fatigue near the end. Shorter sessions more often beat long ones.'
      });
    }
    if (report.totals.breaks >= 4 && settings.trialsPerSession > 6) {
      advice.push({
        key: 'trialsPerSession', from: settings.trialsPerSession, to: Math.max(6, settings.trialsPerSession - 2),
        label: 'Shorten each session',
        why: report.totals.breaks + ' break requests this week. Asking for a break is exactly the right behaviour — meet it by making the work shorter.'
      });
    }
    if (touched.length && report.totals.mastery >= 0.9 && settings.tokenGoal < 8) {
      advice.push({
        key: 'tokenGoal', from: settings.tokenGoal, to: Math.min(8, settings.tokenGoal + 2),
        label: 'Thin the reward schedule',
        why: 'Meeting the level on ' + pct(report.totals.mastery) + '% of questions. Requiring more stars per reward builds persistence and moves towards natural classroom reinforcement.'
      });
    }
    if (touched.length && report.totals.mastery < 0.5 && settings.tokenGoal > 3) {
      advice.push({
        key: 'tokenGoal', from: settings.tokenGoal, to: 3,
        label: 'Reward more often',
        why: 'A dense reward schedule keeps a struggling learner in the game. Thin it again once independence is back above 70%.'
      });
    }

    return {
      weekOf: weekKey(forWeekTs),
      label: 'Week of ' + pretty(weekStart(forWeekTs)),
      createdAt: Date.now(),
      basedOn: report.weekOf,
      focus: focus,
      maintenance: maintenance.slice(0, 3),
      advice: advice,
      headline: headline(report, focus)
    };
  }

  function headline(report, focus) {
    if (!report.totals.trials) return 'No practice recorded last week — start with two short sessions to get going again.';
    var top = focus[0];
    if (!top) return 'Everything is at maintenance level. Time to introduce new skills.';
    if (top.state === 'struggling') return 'Priority this week: make ' + top.name + ' successful again by dropping a level.';
    if (top.state === 'stalled' && top.focusLabels.length) return 'Priority this week: drill ' + top.focusLabels.slice(0, 2).join(' and ') + ' in ' + top.name + '.';
    if (top.state === 'stalled') return 'Priority this week: give more response time on ' + top.name + '.';
    if (top.state === 'untouched') return 'Priority this week: introduce ' + top.name + '.';
    return 'Priority this week: keep the momentum in ' + top.name + '.';
  }

  /* ====================================================================
     3. Public entry points
     ==================================================================== */

  /* Review the week containing `ts` (default: last completed week) and write
     the plan for the following week. */
  function review(profile, ts) {
    var base = ts || (Date.now() - 7 * DAY);
    var from = weekStart(base);
    var to = from + 7 * DAY;
    var report = analyse(profile, from, to);
    var plan = makePlan(profile, report, to);
    w.STORE.savePlan(profile, plan, report);
    return { report: report, plan: plan };
  }

  /* A live view of the week in progress, without saving anything. */
  function thisWeek(profile) {
    var from = weekStart(Date.now());
    return analyse(profile, from, from + 7 * DAY);
  }

  /* The plan the app should be following right now. */
  function activePlan(profile) {
    return w.STORE.currentPlan(profile, weekKey(Date.now()));
  }

  function planFor(profile, skillId) {
    var plan = activePlan(profile);
    if (!plan) return null;
    var all = plan.focus.concat(plan.maintenance || []);
    for (var i = 0; i < all.length; i++) {
      if (all[i].skillId === skillId) {
        all[i].weekOfApplied = plan.weekOf;   // lets the app apply it exactly once
        return all[i];
      }
    }
    return null;
  }

  w.PLANNER = {
    review: review,
    thisWeek: thisWeek,
    analyse: analyse,
    makePlan: makePlan,
    activePlan: activePlan,
    planFor: planFor,
    weekStart: weekStart,
    weekKey: weekKey,
    pretty: pretty,
    pct: pct,
    STATE_TEXT: STATE_TEXT,
    itemLabel: itemLabel
  };
})(window);
