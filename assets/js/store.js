/* ==========================================================================
   SmartTeach — storage
   Everything lives in this browser, under one key. No account, no server, no
   child's data leaving the device. Export/import is how it moves.
   ========================================================================== */
(function (w) {
  'use strict';

  var KEY = 'smartteach.v1';

  var DEFAULT_SETTINGS = {
    audio: true,             // speak instructions and feedback
    voiceURI: null,          // which speech voice; null = best available
    reduceMotion: false,
    trialsPerSession: 10,    // some learners can manage 4, not 10
    sessionsPerDay: 3,       // little and often — the app says when to stop
    tokenGoal: 5,            // stars needed before the reinforcer
    reinforcer: 'balloon',   // what the child is working towards
    promptDelaySec: 4,       // wait before offering a prompt
    switchAccess: false,     // keyboard/switch scanning instead of touch
    scanSpeedSec: 1.6,
    bigTargets: false        // fewer, larger targets regardless of level
  };

  function blank() { return { profiles: [], activeId: null, createdAt: Date.now() }; }

  function load() {
    try {
      var raw = w.localStorage.getItem(KEY);
      if (!raw) return blank();
      var d = JSON.parse(raw);
      if (!d || !Array.isArray(d.profiles)) return blank();
      return d;
    } catch (e) { return blank(); }
  }

  function save(d) {
    try { w.localStorage.setItem(KEY, JSON.stringify(d)); return true; }
    catch (e) { return false; }
  }

  var db = load();

  function uid() { return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  function newProfile(name, avatar) {
    var p = {
      id: uid(),
      name: name || 'New learner',
      avatar: avatar || '🙂',
      created: Date.now(),
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      skills: {},      // skillId -> { level, sessions: [], lastPlayed }
      log: [],         // rolling trial-level record, newest last
      plans: [],       // one generated plan per week, newest last
      reports: [],     // the weekly reports those plans came from
      checks: []       // Starting Point Checks, oldest first
    };
    db.profiles.push(p);
    db.activeId = p.id;
    save(db);
    return p;
  }

  function profile(id) {
    for (var i = 0; i < db.profiles.length; i++) if (db.profiles[i].id === id) return db.profiles[i];
    return null;
  }

  function active() { return profile(db.activeId) || db.profiles[0] || null; }

  function setActive(id) { db.activeId = id; save(db); return active(); }

  function removeProfile(id) {
    db.profiles = db.profiles.filter(function (p) { return p.id !== id; });
    if (db.activeId === id) db.activeId = db.profiles.length ? db.profiles[0].id : null;
    save(db);
  }

  /* skill record, created on first use */
  function skillRecord(p, skillId) {
    if (!p.skills[skillId]) p.skills[skillId] = { level: 1, sessions: [], lastPlayed: null };
    return p.skills[skillId];
  }

  /* Append one trial. Kept small — this file can grow to thousands of rows. */
  function logTrial(p, row) {
    if (!p.log) p.log = [];
    p.log.push(row);
    if (p.log.length > 6000) p.log = p.log.slice(-6000);
  }

  /* Older profiles predate plans/reports — fill the gaps on read. */
  function ensure(p) {
    if (!p) return p;
    if (!p.log) p.log = [];
    if (!p.plans) p.plans = [];
    if (!p.reports) p.reports = [];
    if (!p.checks) p.checks = [];
    if (!p.skills) p.skills = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (k) {
      if (p.settings[k] === undefined) p.settings[k] = DEFAULT_SETTINGS[k];
    });
    return p;
  }

  function savePlan(p, plan, report) {
    ensure(p);
    p.plans = p.plans.filter(function (x) { return x.weekOf !== plan.weekOf; });
    p.plans.push(plan);
    if (report) {
      p.reports = p.reports.filter(function (x) { return x.weekOf !== report.weekOf; });
      p.reports.push(report);
    }
    if (p.plans.length > 60) p.plans = p.plans.slice(-60);
    if (p.reports.length > 60) p.reports = p.reports.slice(-60);
    save(db);
  }

  function currentPlan(p, weekOf) {
    ensure(p);
    for (var i = p.plans.length - 1; i >= 0; i--) if (p.plans[i].weekOf === weekOf) return p.plans[i];
    return null;
  }

  function commit() { return save(db); }

  function exportJson() {
    return JSON.stringify({ exported: new Date().toISOString(), app: 'SmartTeach', data: db }, null, 2);
  }

  function importJson(text) {
    var parsed = JSON.parse(text);
    var incoming = parsed && parsed.data ? parsed.data : parsed;
    if (!incoming || !Array.isArray(incoming.profiles)) throw new Error('That file is not a SmartTeach backup.');
    db = incoming;
    save(db);
    return db;
  }

  function reset() { db = blank(); save(db); }

  /* ---------------- parent code ----------------
     A four-digit code that stops a child wandering out of their activities
     into settings, another learner's records, or the reports.

     Being straight about what this is: a child-deterrent, not security. The
     code sits in this browser's storage in plain text, and anyone with the
     device and some determination gets past it. Its job is to stop a child who
     taps everything from leaving the part of the app meant for them. */
  function hasPin() { return !!(db.pin && String(db.pin).length >= 4); }
  function setPin(pin) { db.pin = pin ? String(pin) : null; save(db); }
  function checkPin(pin) { return hasPin() && String(pin) === String(db.pin); }

  /* Child lock hides the way out completely; reaching it needs a long press. */
  function childLock(value) {
    if (value === undefined) return !!db.childLock;
    db.childLock = !!value;
    save(db);
    return db.childLock;
  }

  w.STORE = {
    all: function () { return db; },
    profiles: function () { return db.profiles; },
    newProfile: newProfile,
    profile: function (id) { return ensure(profile(id)); },
    active: function () { return ensure(active()); },
    setActive: function (id) { return ensure(setActive(id)); },
    savePlan: savePlan,
    currentPlan: currentPlan,
    removeProfile: removeProfile,
    skillRecord: skillRecord,
    logTrial: logTrial,
    commit: commit,
    exportJson: exportJson,
    importJson: importJson,
    reset: reset,
    hasPin: hasPin,
    setPin: setPin,
    checkPin: checkPin,
    childLock: childLock,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS
  };
})(window);
