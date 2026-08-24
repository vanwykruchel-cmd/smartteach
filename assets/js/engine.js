/* ==========================================================================
   SmartTeach — teaching engine
   Builds each trial, decides what counts as mastery, and moves the learner up
   or back down a level. The rules here are the product: guided starts that
   still demand a real choice, systematic prompt fading, and advancement
   written the way an IEP goal is.
   ========================================================================== */
(function (w) {
  'use strict';

  var C = w.CURRICULUM;

  /* ---------- helpers ---------- */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(arr) { return arr[rnd(arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function without(arr, idOrIds) {
    var ids = [].concat(idOrIds);
    return arr.filter(function (x) { return ids.indexOf(x.id !== undefined ? x.id : x) === -1; });
  }
  function range(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }

  /* Things that are easy to confuse. "near" distractors come from here, which
     is what makes level 4+ genuinely harder rather than just busier. */
  var CONFUSABLE = {
    color: { red: ['pink', 'orange'], pink: ['red', 'purple'], orange: ['red', 'yellow'],
             yellow: ['orange', 'white'], green: ['blue', 'yellow'], blue: ['purple', 'green'],
             purple: ['blue', 'pink'], brown: ['black', 'orange'], black: ['brown', 'purple'],
             white: ['yellow', 'pink'] },
    letter: { B: ['D', 'P', 'R'], D: ['B', 'O', 'P'], P: ['B', 'R', 'F'], R: ['P', 'B', 'K'],
              M: ['N', 'W'], N: ['M', 'H'], W: ['M', 'V'], C: ['G', 'O', 'Q'], G: ['C', 'O'],
              O: ['Q', 'C', 'D'], Q: ['O', 'G'], E: ['F', 'B'], F: ['E', 'P'], I: ['J', 'L', 'T'],
              J: ['I', 'L'], L: ['I', 'T'], T: ['I', 'L'], U: ['V', 'Y'], V: ['U', 'W', 'Y'],
              Y: ['V', 'X'], S: ['Z', 'C'], Z: ['S', 'N'], K: ['X', 'R'], X: ['K', 'Y'],
              A: ['H', 'V'], H: ['N', 'A'] },
    numeral: { 0: [8, 6, 9], 1: [7, 4], 2: [5, 7], 3: [8, 5], 4: [1, 9], 5: [2, 3, 6],
               6: [9, 0, 5], 7: [1, 2], 8: [3, 0, 6], 9: [6, 4, 0], 10: [1, 0] }
  };

  function distractors(kind, correctId, all, count, mode) {
    var others = all.filter(function (x) { return String(x.id) !== String(correctId); });
    if (count <= 0) return [];
    if (mode === 'near' && CONFUSABLE[kind] && CONFUSABLE[kind][correctId]) {
      var nearIds = CONFUSABLE[kind][correctId].map(String);
      var near = others.filter(function (x) { return nearIds.indexOf(String(x.id)) > -1; });
      var rest = shuffle(others.filter(function (x) { return nearIds.indexOf(String(x.id)) === -1; }));
      return shuffle(near).concat(rest).slice(0, count);
    }
    if (mode === 'far' && CONFUSABLE[kind] && CONFUSABLE[kind][correctId]) {
      var badIds = CONFUSABLE[kind][correctId].map(String);
      var far = others.filter(function (x) { return badIds.indexOf(String(x.id)) === -1; });
      return shuffle(far.length >= count ? far : others).slice(0, count);
    }
    return shuffle(others).slice(0, count);
  }

  /* ---------- choice builders, one per pool ---------- */
  var POOLS = {
    colorMatch: function (lv) {
      var target = pick(C.COLORS);
      var opts = [target].concat(distractors('color', target.id, C.COLORS, lv.field - 1, lv.distract));
      return {
        sd: 'Find the one that matches.',
        speak: 'Find the one that matches',
        sample: { kind: 'swatch', hex: target.hex, label: '' },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'swatch', hex: c.hex, label: '' }; }),
        correctId: target.id, answerSpeak: target.name
      };
    },

    colorName: function (lv) {
      var target = pick(C.COLORS);
      var opts = [target].concat(distractors('color', target.id, C.COLORS, lv.field - 1, lv.distract));
      return {
        sd: 'Touch ' + target.name + '.',
        speak: 'Touch ' + target.name,
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'swatch', hex: c.hex, label: c.name }; }),
        correctId: target.id, answerSpeak: target.name
      };
    },

    colorPattern: function (lv) {
      var a = pick(C.COLORS);
      var b = pick(without(C.COLORS, a.id));
      var unit = lv.n >= 3 ? [a, a, b] : [a, b];
      var seq = [];
      while (seq.length < 6) seq = seq.concat(unit);
      seq = seq.slice(0, 6);
      var answer = unit[6 % unit.length];   // the 7th item continues the unit
      var opts = [answer].concat(distractors('color', answer.id, C.COLORS, lv.field - 1, lv.distract));
      return {
        sd: 'What comes next?',
        speak: 'What comes next',
        strip: seq.map(function (c) { return { kind: 'swatch', hex: c.hex }; }),
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'swatch', hex: c.hex, label: c.name }; }),
        correctId: answer.id, answerSpeak: answer.name
      };
    },

    count: function (lv) {
      var max = lv.max || 5;
      var n = 1 + rnd(max);
      var sym = pick(C.COUNTABLES);
      var nums = range(0, 10).map(function (i) { return { id: i, label: String(i) }; });
      var opts = [{ id: n, label: String(n) }]
        .concat(distractors('numeral', n, nums, lv.field - 1, lv.distract));
      return {
        sd: 'How many?',
        speak: 'How many',
        countables: { sym: sym, n: n },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'numeral', label: c.label }; }),
        correctId: n, answerSpeak: String(n)
      };
    },

    numeralName: function (lv) {
      var n = rnd(11);
      var nums = range(0, 10).map(function (i) { return { id: i, label: String(i) }; });
      var opts = [{ id: n, label: String(n) }]
        .concat(distractors('numeral', n, nums, lv.field - 1, lv.distract));
      return {
        sd: 'Touch the number ' + n + '.',
        speak: 'Touch the number ' + n,
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'numeral', label: c.label }; }),
        correctId: n, answerSpeak: String(n)
      };
    },

    quantity: function (lv) {
      var n = 1 + rnd(Math.min(10, 3 + lv.n));
      var sym = pick(C.COUNTABLES);
      var all = range(1, 10).map(function (i) { return { id: i, label: String(i) }; });
      var wrongs = distractors('numeral', n, all, lv.field - 1, lv.distract);
      var opts = [{ id: n, n: n }].concat(wrongs.map(function (x) { return { id: x.id, n: x.id }; }));
      return {
        sd: 'Which group has ' + n + '?',
        speak: 'Which group has ' + n,
        sample: { kind: 'numeral', label: String(n) },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'set', sym: sym, n: c.n }; }),
        correctId: n, answerSpeak: String(n)
      };
    },

    numberOrder: function (lv) {
      var max = lv.max || 5;
      var len = Math.min(lv.field || 5, max);
      var start = 1 + rnd(Math.max(1, max - len + 1));
      var seq = range(start, start + len - 1);
      /* At the guided level most of the run is already laid out, leaving two
         tiles to place — enough that the child still has to work out which
         comes first, which is the whole point of the task. */
      var given = lv.n === 1 ? Math.max(0, len - 2) : 0;
      var remaining = seq.slice(given);
      return {
        sd: 'Put the numbers in order, smallest first.',
        speak: 'Put the numbers in order, smallest first',
        order: seq,
        given: given,
        choices: shuffle(remaining).map(function (n) { return { id: n, kind: 'numeral', label: String(n) }; }),
        correctId: seq[given], answerSpeak: seq.join(', ')
      };
    },

    addition: function (lv) {
      var max = lv.max || 5;
      var b = lv.n === 1 ? 1 : 1 + rnd(Math.min(3, max - 1));
      var a = 1 + rnd(Math.max(1, max - b));
      var sum = a + b;
      var sym = pick(C.COUNTABLES);
      var all = range(1, 10).map(function (i) { return { id: i, label: String(i) }; });
      var opts = [{ id: sum, label: String(sum) }]
        .concat(distractors('numeral', sum, all, lv.field - 1, lv.distract));
      return {
        sd: a + ' and ' + b + ' makes how many?',
        speak: a + ' and ' + b + ', how many altogether',
        addition: { a: a, b: b, sym: sym },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'numeral', label: c.label }; }),
        correctId: sum, answerSpeak: String(sum)
      };
    },

    letterName: function (lv) {
      var letters = C.LETTERS.map(function (l) { return { id: l, label: l }; });
      var target = pick(letters);
      var opts = [target].concat(distractors('letter', target.id, letters, lv.field - 1, lv.distract));
      return {
        sd: 'Touch the letter ' + target.id + '.',
        speak: 'Touch the letter ' + target.id,
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'letter', label: c.label }; }),
        correctId: target.id, answerSpeak: target.id
      };
    },

    initialSound: function (lv) {
      var item = pick(C.INITIAL_SOUND_WORDS);
      var letters = C.LETTERS.map(function (l) { return { id: l, label: l }; });
      var opts = [{ id: item.letter, label: item.letter }]
        .concat(distractors('letter', item.letter, letters, lv.field - 1, lv.distract));
      return {
        sd: 'What letter does "' + item.word + '" start with?',
        speak: item.word + '. What letter does ' + item.word + ' start with',
        sample: { kind: 'picture', sym: item.sym, label: item.word },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'letter', label: c.label }; }),
        correctId: item.letter, answerSpeak: item.letter
      };
    },

    sightWord: function (lv) {
      var pool = C.SIGHT_WORDS.slice(0, Math.min(C.SIGHT_WORDS.length, 6 + lv.n * 6));
      var words = pool.map(function (x) { return { id: x, label: x }; });
      var target = pick(words);
      var opts = [target].concat(distractors('word', target.id, words, lv.field - 1, lv.distract));
      return {
        sd: 'Touch the word "' + target.id + '".',
        speak: 'Touch the word ' + target.id,
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'word', label: c.label }; }),
        correctId: target.id, answerSpeak: target.id
      };
    },

    wordPicture: function (lv) {
      var target = pick(C.WORD_PICTURES);
      var all = C.WORD_PICTURES.map(function (x) { return { id: x.word, sym: x.sym }; });
      var opts = [{ id: target.word, sym: target.sym }]
        .concat(distractors('wordpic', target.word, all, lv.field - 1, lv.distract));
      return {
        sd: 'Which picture is "' + target.word + '"?',
        speak: 'Which picture is ' + target.word,
        sample: { kind: 'word', label: target.word },
        choices: shuffle(opts).map(function (c) { return { id: c.id, kind: 'picture', sym: c.sym, label: '' }; }),
        correctId: target.word, answerSpeak: target.word
      };
    },

    /* The catching games run their own moving field in play.js, so this only
       has to describe the same question as a still one — used by any generic
       caller, and as the fallback if a device cannot animate. */
    'catch': function (lv, skill) {
      var kind = (skill && skill.catchKind) || 'numeral';
      var pool, key;
      if (kind === 'color') {
        pool = C.COLORS.map(function (c) { return { id: c.id, label: c.name, hex: c.hex }; });
        key = 'color';
      } else if (kind === 'letter') {
        pool = C.LETTERS.map(function (l) { return { id: l, label: l }; });
        key = 'letter';
      } else {
        pool = range(0, 10).map(function (n) { return { id: n, label: String(n) }; });
        key = 'numeral';
      }
      var target = pick(pool);
      var opts = [target].concat(distractors(key, target.id, pool, lv.field - 1, lv.distract));
      var name = kind === 'color' ? target.label
               : (kind === 'numeral' ? 'number ' + target.label : 'letter ' + target.label);
      return {
        sd: 'Catch the ' + name + '.',
        speak: 'Catch the ' + name,
        choices: shuffle(opts).map(function (c) {
          return kind === 'color'
            ? { id: c.id, kind: 'swatch', hex: c.hex, label: c.label }
            : { id: c.id, kind: kind === 'numeral' ? 'numeral' : 'letter', label: c.label };
        }),
        correctId: target.id, answerSpeak: target.label
      };
    },

    aac: function (lv) {
      var items = [
        { id: 'water', sym: 'drop',  label: 'water' }, { id: 'snack', sym: 'pretzel', label: 'snack' },
        { id: 'play',  sym: 'teddy', label: 'play' },  { id: 'book',  sym: 'book',    label: 'book' },
        { id: 'music', sym: 'music', label: 'music' }, { id: 'help',  sym: 'hand',    label: 'help' }
      ].slice(0, lv.field);
      var target = pick(items);
      return {
        sd: 'Ask for ' + target.label + '.',
        speak: 'Ask for ' + target.label,
        choices: items.map(function (c) { return { id: c.id, kind: 'aac', sym: c.sym, label: c.label }; }),
        correctId: target.id, answerSpeak: target.label,
        keepOrder: true   // an AAC board must never reshuffle
      };
    }
  };

  /* ---------- public ---------- */
  function levelOf(skill, n) {
    return skill.levels[Math.max(0, Math.min(skill.levels.length - 1, n - 1))];
  }

  /* focusItems comes from the weekly plan: the specific letters, numbers or
     colours this child is actually getting wrong. About two thirds of trials
     are steered onto them; the rest stay varied so the skill still
     generalises and the session doesn't become a drill. */
  function buildTrial(skill, levelNum, settings, focusItems, avoidItem) {
    var lv = JSON.parse(JSON.stringify(levelOf(skill, levelNum)));
    if (settings && settings.bigTargets) lv.field = Math.min(lv.field, 3);

    var t = POOLS[skill.pool](lv, skill);

    /* Never ask the same thing twice running. The same sum four times over is
       not practice, it is a loop, and a child stops attending to the question
       at all. */
    if (avoidItem != null) {
      for (var a = 0; a < 12 && String(t.correctId) === String(avoidItem); a++) {
        t = POOLS[skill.pool](lv, skill);
      }
    }

    if (focusItems && focusItems.length && Math.random() < 0.65) {
      var wanted = focusItems.map(String);
      /* Pools with a big item set (26 letters, 40 sight words) need plenty of
         redraws before a targeted item comes up by chance. */
      for (var i = 0; i < 40 && wanted.indexOf(String(t.correctId)) === -1; i++) {
        t = POOLS[skill.pool](lv, skill);
      }
      t.targeted = wanted.indexOf(String(t.correctId)) > -1;
    }
    t.level = lv;
    t.skillId = skill.id;
    return t;
  }

  /* Session scoring. "Independent" is the number that matters — a correct
     answer after a prompt is teaching, not mastery. */
  /* Only the teaching block counts towards the criterion. The warm-up is a
     level down and the stretch is a level up — folding either into the score
     would make the number describe the session's shape rather than the
     child's skill. Both are still reported, because "cleared the stretch"
     and "needed the warm-up" are useful things for an adult to know. */
  function scoreSession(rows) {
    var teach = rows.filter(function (r) { return !r.phase || r.phase === 'teach'; });
    var warm = rows.filter(function (r) { return r.phase === 'warm'; });
    var stretch = rows.filter(function (r) { return r.phase === 'stretch'; });

    var trials = teach.length;
    var correct = 0, independent = 0, atLevel = 0, prompted = 0;
    teach.forEach(function (r) {
      if (r.correct) correct++;
      if (r.correct && r.prompt === 'independent') independent++;
      if (r.atLevel) atLevel++;
      if (r.prompt !== 'independent') prompted++;
    });

    return {
      trials: trials,
      correct: correct,
      independent: independent,   // no prompt at all — the clinical number
      atLevel: atLevel,           // met what this level asks — drives advancement
      prompted: prompted,
      accuracy: trials ? correct / trials : 0,
      independence: trials ? independent / trials : 0,
      mastery: trials ? atLevel / trials : 0,
      allTrials: rows.length,
      warmUp: { trials: warm.length, correct: warm.filter(function (r) { return r.correct; }).length },
      stretch: {
        trials: stretch.length,
        correct: stretch.filter(function (r) { return r.atLevel; }).length,
        cleared: stretch.length > 0 && stretch.every(function (r) { return r.atLevel; })
      }
    };
  }

  /* Decide whether this session moves the learner. Returns
     { level, change: 'up' | 'down' | 'same', reason } */
  function evaluate(skill, record) {
    var M = C.MASTERY;
    var s = record.sessions;
    var level = record.level;
    var top = skill.levels.length;
    if (s.length < M.sessionsToAdvance) return { level: level, change: 'same', reason: 'Building a picture — needs a couple of sessions at this level.' };

    var recent = s.slice(-M.sessionsToAdvance).filter(function (x) { return x.level === level; });
    if (recent.length === M.sessionsToAdvance &&
        recent.every(function (x) { return (x.mastery !== undefined ? x.mastery : x.independence) >= M.accuracyToAdvance; })) {
      if (level >= top) return { level: level, change: 'same', reason: 'Top level held. This skill is mastered.' };
      var clearedStretch = recent.every(function (x) { return x.stretch && x.stretch.cleared; });
      return {
        level: level + 1, change: 'up',
        reason: clearedStretch
          ? 'Two sessions at ' + Math.round(M.accuracyToAdvance * 100) + '%+, and the harder stretch questions were cleared both times. Moving up.'
          : 'Two sessions at ' + Math.round(M.accuracyToAdvance * 100) + '%+ on the teaching questions. Moving up.'
      };
    }

    var recentDrop = s.slice(-M.sessionsToDrop).filter(function (x) { return x.level === level; });
    if (level > 1 && recentDrop.length === M.sessionsToDrop &&
        recentDrop.every(function (x) { return x.accuracy < M.accuracyToDrop; })) {
      return { level: level - 1, change: 'down', reason: 'Two hard sessions in a row. Stepping back so it stays successful.' };
    }
    return { level: level, change: 'same', reason: 'Keep practising at this level.' };
  }

  w.ENGINE = {
    buildTrial: buildTrial,
    levelOf: levelOf,
    scoreSession: scoreSession,
    evaluate: evaluate,
    shuffle: shuffle,
    pick: pick,
    range: range,
    distractors: distractors
  };
})(window);
