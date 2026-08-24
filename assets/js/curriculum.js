/* ==========================================================================
   SmartTeach — curriculum
   Every skill declares: which Common Core standard it serves, the IEP-style
   goal it maps to, and a ladder of levels. A level is not "harder questions" —
   it is a specific change to field size, prompt level, and distractor
   similarity, which is how teaching actually progresses for these learners.
   ========================================================================== */
(function (w) {
  'use strict';

  /* ---------- content pools ---------- */
  var COLORS = [
    { id: 'red',    name: 'red',    hex: '#D33F3F' },
    { id: 'blue',   name: 'blue',   hex: '#2F6FBF' },
    { id: 'yellow', name: 'yellow', hex: '#E8B93D' },
    { id: 'green',  name: 'green',  hex: '#3E8E5A' },
    { id: 'orange', name: 'orange', hex: '#DE7B32' },
    { id: 'purple', name: 'purple', hex: '#7A5AA8' },
    { id: 'pink',   name: 'pink',   hex: '#DE7BA8' },
    { id: 'brown',  name: 'brown',  hex: '#8A6242' },
    { id: 'black',  name: 'black',  hex: '#2B2B2B' },
    { id: 'white',  name: 'white',  hex: '#F7F4EC' }
  ];

  /* Objects children are asked to count. Kept concrete and familiar. */
  var COUNTABLES = ['apple', 'star', 'fish', 'car', 'flower', 'bird', 'cookie', 'ball', 'butterfly', 'balloon'];

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  /* Letter sounds used for the initial-sound skill (single consonants first) */
  var INITIAL_SOUND_WORDS = [
    { word: 'mop',  letter: 'M', sym: 'mop' },  { word: 'sun',  letter: 'S', sym: 'sun' },
    { word: 'ball', letter: 'B', sym: 'ball' }, { word: 'cat',  letter: 'C', sym: 'cat' },
    { word: 'dog',  letter: 'D', sym: 'dog' },  { word: 'fish', letter: 'F', sym: 'fish' },
    { word: 'hat',  letter: 'H', sym: 'hat' },  { word: 'leaf', letter: 'L', sym: 'leaf' },
    { word: 'nest', letter: 'N', sym: 'nest' }, { word: 'pig',  letter: 'P', sym: 'pig' },
    { word: 'rain', letter: 'R', sym: 'rain' }, { word: 'top',  letter: 'T', sym: 'top' }
  ];

  /* Dolch pre-primer list — the highest-value sight words to teach first */
  var SIGHT_WORDS = [
    'a', 'and', 'away', 'big', 'blue', 'can', 'come', 'down', 'find', 'for',
    'funny', 'go', 'help', 'here', 'I', 'in', 'is', 'it', 'jump', 'little',
    'look', 'make', 'me', 'my', 'not', 'one', 'play', 'red', 'run', 'said',
    'see', 'the', 'three', 'to', 'two', 'up', 'we', 'where', 'yellow', 'you'
  ];

  var WORD_PICTURES = [
    { word: 'cat', sym: 'cat' },   { word: 'dog', sym: 'dog' },   { word: 'sun', sym: 'sun' },
    { word: 'bus', sym: 'bus' },   { word: 'cup', sym: 'cup' },   { word: 'hat', sym: 'hat' },
    { word: 'bed', sym: 'bed' },   { word: 'pig', sym: 'pig' },   { word: 'box', sym: 'box' },
    { word: 'fish', sym: 'fish' }, { word: 'star', sym: 'star' }, { word: 'book', sym: 'book' }
  ];

  /* ---------- domains ----------
     Strands are how the child's map is organised. Domains are how a report is
     organised — grouped the way a parent or an evaluation team thinks about a
     child, so the Starting Point Check reads like something recognisable.

     IMPORTANT: these are criterion-referenced descriptions of what a child did
     on these particular tasks. They are not norm-referenced, there are no age
     equivalents or standard scores, and nothing here establishes eligibility
     or a diagnosis. See the wording in assess.js, which says so on the report
     itself. */
  var DOMAINS = [
    {
      id: 'talking', name: 'Talking & asking', icon: 'mark-talk',
      what: 'Using words or symbols to ask for things and tell people what they want.',
      formal: 'Expressive communication'
    },
    {
      id: 'understanding', name: 'Understanding what I hear', icon: 'mark-listen',
      what: 'Hearing a word and showing you know what it means by finding it.',
      formal: 'Receptive language'
    },
    {
      id: 'matching', name: 'Matching & thinking', icon: 'mark-match',
      what: 'Seeing that things are the same or different, sorting them, and spotting a pattern.',
      formal: 'Visual matching, categorisation and early reasoning'
    },
    {
      id: 'reading', name: 'Early reading', icon: 'book',
      what: 'Letter sounds, reading whole words on sight, and knowing what a word means.',
      formal: 'Emergent literacy and phonological awareness'
    },
    {
      id: 'maths', name: 'Early maths', icon: 'mark-count',
      what: 'Counting, knowing how many, putting numbers in order and adding.',
      formal: 'Early numeracy'
    }
  ];

  /* ---------- strands ---------- */
  var STRANDS = [
    { id: 'colors',  name: 'Colours',        cls: 'cat-feelings', icon: 'mark-paint', blurb: 'Matching, naming and sorting colour — the first categorising skill.' },
    { id: 'numbers', name: 'Numbers',        cls: 'cat-food',     icon: 'mark-count', blurb: 'Counting, numerals, quantity and early addition.' },
    { id: 'words',   name: 'Words',          cls: 'cat-places',   icon: 'book', blurb: 'Letters, sounds, sight words and reading for meaning.' },
    { id: 'comm',    name: 'Communication',  cls: 'cat-help',     icon: 'mark-talk', blurb: 'The AAC board — requesting, choosing and commenting.' }
  ];

  /* ---------- levels ----------
     field    : how many choices on screen (1 = errorless)
     prompt   : 'full' | 'partial' | 'gestural' | 'independent'
     distract : 'none' | 'far' | 'near'  (how similar the wrong answers are)
  */
  function ladder(specs) { return specs.map(function (s, i) { s.n = i + 1; return s; }); }

  /* Every level asks the child to discriminate between at least two things.
     A field of one is sometimes called "errorless", but it removes the choice
     altogether — nothing is taught and nothing is tested, because there is no
     decision to make. Proper errorless teaching keeps the discrimination and
     removes the *failure*: two clearly different options, with the right one
     prompted, so the child chooses correctly and the prompt then fades. */
  var STANDARD_LADDER = ladder([
    { name: 'Guided',      field: 2, prompt: 'full',        distract: 'far',  note: 'Two very different choices, with the right one highlighted from the start. A real choice, made successfully.' },
    { name: 'Two choices', field: 2, prompt: 'partial',     distract: 'far',  note: 'Same two choices, but the highlight only appears after a pause — the child gets first go at it alone.' },
    { name: 'Three',       field: 3, prompt: 'gestural',    distract: 'far',  note: 'Three choices. Help shrinks to a gentle nudge, and only if it is needed.' },
    { name: 'Four',        field: 4, prompt: 'gestural',    distract: 'near', note: 'Four choices, and the wrong answers now look similar to the right one.' },
    { name: 'On your own', field: 4, prompt: 'independent', distract: 'near', note: 'No prompt at all unless the child asks for one. This is the goal.' },
    { name: 'Fluent',      field: 6, prompt: 'independent', distract: 'near', note: 'Six choices, no prompts. Now working towards speed and confidence.' }
  ]);

  /* ---------- the catching ladder ----------
     A static grid of choices teaches the concept but nothing else. These
     activities put the same content in MOTION: items drift down the screen and
     have to be caught before they land. That adds visual tracking, sustained
     attention and motor timing — all things a static grid cannot touch.

     The safeguards matter as much as the mechanic. Speed starts absurdly slow
     (eleven seconds to cross the screen at the first level), a missed item lands softly and is
     simply sent again, and a wrong tap does nothing at all. There is no score
     to lose, no lives, and no countdown on screen. Time is a teaching
     dimension here, not a punishment. */
  var CATCH_LADDER = ladder([
    { name: 'One at a time',  field: 2, onScreen: 1, fallSec: 11,  prompt: 'full',        distract: 'none', note: 'A single thing drifting down, very slowly. Just reach out and touch it.' },
    { name: 'Two on screen',  field: 2, onScreen: 2, fallSec: 10,  prompt: 'partial',     distract: 'far',  note: 'Two at a time — one to catch, one to leave alone.' },
    { name: 'Three',          field: 3, onScreen: 3, fallSec: 9,  prompt: 'gestural',    distract: 'far',  note: 'Three at a time, and a little quicker.' },
    { name: 'Four',           field: 4, onScreen: 4, fallSec: 8,   prompt: 'gestural',    distract: 'near', note: 'Four at a time, and now the wrong ones look similar to the right one.' },
    { name: 'Faster',         field: 4, onScreen: 5, fallSec: 6.5, prompt: 'independent', distract: 'near', note: 'Five on screen, falling faster, with no help at all.' },
    { name: 'Catch two',      field: 4, onScreen: 5, fallSec: 6,   prompt: 'independent', distract: 'near', needTwo: true, note: 'Two matching ones have to be caught before either of them lands.' }
  ]);

  /* ---------- skills ---------- */
  var SKILLS = [
    /* ---- COLOURS ---- */
    {
      id: 'color-match', strand: 'colors', game: 'choice',
      domain: 'matching',
      canStem: "Matches a colour to the same colour",
      name: 'Match the colour',
      goal: 'Matches identical colours from a field of up to 4, 8/10 opportunities',
      cc: [{ code: 'K.MD.B.3', text: 'Classify objects into given categories.' }],
      levels: STANDARD_LADDER, pool: 'colorMatch'
    },
    {
      id: 'color-receptive', strand: 'colors', game: 'choice',
      domain: 'understanding',
      canStem: "Finds a colour when someone names it",
      name: 'Find the colour',
      goal: 'Identifies a named colour from a field of up to 4, 8/10 opportunities',
      cc: [{ code: 'K.MD.B.3', text: 'Classify objects into given categories.' },
           { code: 'L.K.5.A', text: 'Sort common objects into categories.' }],
      levels: STANDARD_LADDER, pool: 'colorName'
    },
    {
      id: 'color-pattern', strand: 'colors', game: 'sequence',
      domain: 'matching',
      can: [
        "Continues a simple two-colour pattern when shown what to do",
        "Continues a two-colour pattern from three choices",
        "Continues a longer repeating pattern (red, red, blue…)",
        "Works out what comes next in a pattern with no help"
      ],
      name: 'Finish the pattern',
      goal: 'Extends an AB / AAB colour pattern independently, 4/5 opportunities',
      cc: [{ code: 'K.MD.B.3', text: 'Classify objects into given categories.' }],
      levels: ladder([
        { name: 'AB pattern',  field: 2, prompt: 'full',        distract: 'far',  note: 'Red, blue, red, blue… one obvious next step.' },
        { name: 'AB harder',   field: 3, prompt: 'gestural',    distract: 'far',  note: 'Same pattern, one extra choice to reject.' },
        { name: 'AAB pattern', field: 3, prompt: 'gestural',    distract: 'near', note: 'A longer repeating unit.' },
        { name: 'Independent', field: 4, prompt: 'independent', distract: 'near', note: 'Mixed pattern types with no prompt.' }
      ]),
      pool: 'colorPattern'
    },

    /* ---- NUMBERS ---- */
    {
      id: 'count-objects', strand: 'numbers', game: 'count',
      domain: 'maths',
      can: [
        "Counts up to 3 things and picks the right number, with support",
        "Counts up to 5 things and picks the right number",
        "Counts up to 8 things, choosing between close numbers",
        "Counts up to 10 things",
        "Counts up to 10 and answers with no counting support"
      ],
      name: 'How many?',
      goal: 'Counts a set of up to 10 and states the total, 8/10 opportunities',
      cc: [{ code: 'K.CC.B.5', text: 'Count to answer "how many?" about up to 20 things.' },
           { code: 'K.CC.B.4', text: 'Understand the relationship between numbers and quantities.' }],
      levels: ladder([
        { name: 'Up to 3',     max: 3,  field: 2, prompt: 'full',        distract: 'far',  note: 'Tap each object as you count. Small, countable sets.' },
        { name: 'Up to 5',     max: 5,  field: 3, prompt: 'partial',     distract: 'far',  note: 'Sets to five, with the counting taps still supported.' },
        { name: 'Up to 8',     max: 8,  field: 3, prompt: 'gestural',    distract: 'near', note: 'Larger sets and closer number choices.' },
        { name: 'Up to 10',    max: 10, field: 4, prompt: 'gestural',    distract: 'near', note: 'Full range to ten.' },
        { name: 'Independent', max: 10, field: 4, prompt: 'independent', distract: 'near', note: 'No counting support — count and answer.' }
      ]),
      pool: 'count'
    },
    {
      id: 'numeral-id', strand: 'numbers', game: 'choice',
      domain: 'understanding',
      canStem: "Finds a number 0–10 when someone names it",
      name: 'Find the number',
      goal: 'Identifies named numerals 0–10 from a field of up to 4, 9/10 opportunities',
      cc: [{ code: 'K.CC.A.3', text: 'Write numbers from 0 to 20; represent a number of objects with a written numeral.' }],
      levels: STANDARD_LADDER, pool: 'numeralName'
    },
    {
      id: 'quantity-match', strand: 'numbers', game: 'choice',
      domain: 'matching',
      canStem: "Matches a number to a group of that many things",
      name: 'How many is that?',
      goal: 'Matches a set of objects to the correct numeral, 8/10 opportunities',
      cc: [{ code: 'K.CC.B.4', text: 'Understand the relationship between numbers and quantities.' },
           { code: 'K.CC.C.6', text: 'Identify whether one group is greater than, less than, or equal to another.' }],
      levels: STANDARD_LADDER, pool: 'quantity'
    },
    {
      id: 'number-order', strand: 'numbers', game: 'sequence',
      domain: 'maths',
      can: [
        "Puts the last number of 1–3 in place",
        "Puts 1 to 5 in order",
        "Puts five numbers from 1–10 in order",
        "Puts numbers in order with no help and no starting number"
      ],
      name: 'Put them in order',
      goal: 'Sequences numerals 1–10 in order, 4/5 opportunities',
      cc: [{ code: 'K.CC.A.1', text: 'Count to 100 by ones and by tens.' },
           { code: 'K.CC.A.2', text: 'Count forward beginning from a given number.' }],
      levels: ladder([
        { name: '1 to 3',      max: 3,  field: 3, prompt: 'full',        distract: 'far',  note: 'Three numerals, first one already placed.' },
        { name: '1 to 5',      max: 5,  field: 5, prompt: 'partial',     distract: 'far',  note: 'Five numerals in order.' },
        { name: '1 to 10',     max: 10, field: 5, prompt: 'gestural',    distract: 'near', note: 'A run of five taken from anywhere in 1–10.' },
        { name: 'Independent', max: 10, field: 5, prompt: 'independent', distract: 'near', note: 'No prompt, no starting number given.' }
      ]),
      pool: 'numberOrder'
    },
    {
      id: 'add-within-5', strand: 'numbers', game: 'choice',
      domain: 'maths',
      can: [
        "Adds one more, with every object visible",
        "Adds two small groups to make 3 or fewer",
        "Adds two groups to make up to 5",
        "Adds to 5 with no prompting"
      ],
      name: 'Adding together',
      goal: 'Solves addition within 5 using objects, 8/10 opportunities',
      cc: [{ code: 'K.OA.A.1', text: 'Represent addition and subtraction with objects or drawings.' },
           { code: 'K.OA.A.2', text: 'Solve addition and subtraction word problems within 10.' }],
      levels: ladder([
        { name: 'Add 1',       max: 3, field: 2, prompt: 'full',        distract: 'far',  note: 'Always adding one, with every object shown.' },
        { name: 'Within 3',    max: 3, field: 3, prompt: 'partial',     distract: 'far',  note: 'Totals up to three, objects still visible.' },
        { name: 'Within 5',    max: 5, field: 3, prompt: 'gestural',    distract: 'near', note: 'Totals up to five.' },
        { name: 'Independent', max: 5, field: 4, prompt: 'independent', distract: 'near', note: 'No prompting; objects remain as a support.' }
      ]),
      pool: 'addition'
    },

    /* ---- WORDS ---- */
    {
      id: 'letter-id', strand: 'words', game: 'choice',
      domain: 'understanding',
      canStem: "Finds an uppercase letter when someone names it",
      name: 'Find the letter',
      goal: 'Identifies named uppercase letters from a field of up to 4, 9/10 opportunities',
      cc: [{ code: 'RF.K.1.D', text: 'Recognise and name all upper- and lowercase letters of the alphabet.' }],
      levels: STANDARD_LADDER, pool: 'letterName'
    },
    {
      id: 'initial-sound', strand: 'words', game: 'choice',
      domain: 'reading',
      canStem: "Says which letter a spoken word starts with",
      name: 'What sound starts it?',
      goal: 'Identifies the initial sound of a spoken word, 8/10 opportunities',
      cc: [{ code: 'RF.K.2.D', text: 'Isolate and pronounce the initial, medial and final sounds in CVC words.' },
           { code: 'RF.K.3.A', text: 'Demonstrate basic letter-sound correspondences.' }],
      levels: STANDARD_LADDER, pool: 'initialSound'
    },
    {
      id: 'sight-words', strand: 'words', game: 'choice',
      domain: 'reading',
      canStem: "Reads a common word on sight",
      name: 'Read the word',
      goal: 'Reads pre-primer sight words on sight, 9/10 opportunities',
      cc: [{ code: 'RF.K.3.C', text: 'Read common high-frequency words by sight.' }],
      levels: STANDARD_LADDER, pool: 'sightWord'
    },
    {
      id: 'word-picture', strand: 'words', game: 'choice',
      domain: 'reading',
      canStem: "Matches a written word to the right picture",
      name: 'Which picture?',
      goal: 'Matches a written word to its picture, 8/10 opportunities',
      cc: [{ code: 'RF.K.4', text: 'Read emergent-reader texts with purpose and understanding.' },
           { code: 'RF.K.3.B', text: 'Associate long and short sounds with common spellings for the five major vowels.' }],
      levels: STANDARD_LADDER, pool: 'wordPicture'
    },

    /* ---- CATCHING (the same content, in motion) ---- */
    {
      id: 'catch-colors', strand: 'colors', game: 'catch', catchKind: 'color',
      domain: 'matching',
      can: [
        'Touches a single slowly falling colour before it lands',
        'Catches the named colour while one other falls alongside it',
        'Picks the right colour out of three falling together',
        'Picks it out of four look-alike colours',
        'Tracks five falling colours at speed with no help',
        'Catches two matching colours before either one lands'
      ],
      name: 'Catch the colour',
      goal: 'Tracks and catches a named colour from up to 5 moving items, 8/10 opportunities',
      cc: [{ code: 'K.MD.B.3', text: 'Classify objects into given categories.' }],
      levels: CATCH_LADDER, pool: 'catch'
    },
    {
      id: 'catch-numbers', strand: 'numbers', game: 'catch', catchKind: 'numeral',
      domain: 'understanding',
      can: [
        'Touches a single slowly falling number before it lands',
        'Catches the named number while one other falls alongside it',
        'Finds the right number among three falling together',
        'Finds it among four look-alike numbers (6 and 9, 2 and 5)',
        'Tracks five falling numbers at speed with no help',
        'Catches two of the same number before either one lands'
      ],
      name: 'Catch the number',
      goal: 'Tracks and catches a named numeral from up to 5 moving items, 8/10 opportunities',
      cc: [{ code: 'K.CC.A.3', text: 'Write numbers from 0 to 20; represent a number of objects with a written numeral.' }],
      levels: CATCH_LADDER, pool: 'catch'
    },
    {
      id: 'catch-letters', strand: 'words', game: 'catch', catchKind: 'letter',
      domain: 'understanding',
      can: [
        'Touches a single slowly falling letter before it lands',
        'Catches the named letter while one other falls alongside it',
        'Finds the right letter among three falling together',
        'Finds it among four look-alike letters (b, d, p)',
        'Tracks five falling letters at speed with no help',
        'Catches two of the same letter before either one lands'
      ],
      name: 'Catch the letter',
      goal: 'Tracks and catches a named letter from up to 5 moving items, 8/10 opportunities',
      cc: [{ code: 'RF.K.1.D', text: 'Recognise and name all upper- and lowercase letters of the alphabet.' }],
      levels: CATCH_LADDER, pool: 'catch'
    },

    /* ---- COMMUNICATION ---- */
    {
      id: 'aac-request', strand: 'comm', game: 'aac',
      domain: 'talking',
      can: [
        "Touches a symbol to ask, choosing between two",
        "Asks for the right thing from four symbols",
        "Asks for the right thing from six symbols",
        "Asks for what they want from a full board, unprompted"
      ],
      name: 'Ask for what you want',
      goal: 'Requests a preferred item using the board without a prompt, 8/10 opportunities',
      cc: [{ code: 'SL.K.1', text: 'Participate in collaborative conversations with diverse partners.' },
           { code: 'SL.K.6', text: 'Speak audibly and express thoughts, feelings and ideas clearly.' }],
      levels: ladder([
        { name: 'Two tiles',   field: 2, prompt: 'full',        distract: 'none', note: 'Two large targets. Any touch produces a message.' },
        { name: 'Four tiles',  field: 4, prompt: 'partial',     distract: 'far',  note: 'The first two tiles stay exactly where they were.' },
        { name: 'Six tiles',   field: 6, prompt: 'gestural',    distract: 'far',  note: 'A fuller board — still the same positions.' },
        { name: 'Independent', field: 6, prompt: 'independent', distract: 'near', note: 'The whole board, no prompting.' }
      ]),
      pool: 'aac'
    }
  ];

  /* ---------- mastery rule ----------
     Deliberately matches how an IEP goal is written: a percentage, across a
     number of separate sessions, not a single lucky run. */
  var MASTERY = {
    trialsPerSession: 10,
    accuracyToAdvance: 0.8,     // 80% independent-correct
    sessionsToAdvance: 2,       // across 2 consecutive sessions at that level
    accuracyToDrop: 0.4,        // below 40% twice in a row and we step back
    sessionsToDrop: 2
  };


  /* Plain-language "can do" statements. Skills on the standard ladder generate
     theirs from a stem so the wording stays consistent; the rest spell them out. */
  var LADDER_SUFFIX = [
    'from two very different choices, with the answer highlighted',
    'from two choices, given a moment to try before any hint',
    'from three choices, with a hint only if it is needed',
    'from four similar-looking choices',
    'from four similar-looking choices, with no help at all',
    'from six choices, quickly and with no help'
  ];

  function canDo(skill, levelNum) {
    var i = Math.max(0, Math.min((skill.levels.length - 1), levelNum - 1));
    if (skill.can) return skill.can[i] || skill.can[skill.can.length - 1];
    if (skill.canStem) return skill.canStem + ' ' + (LADDER_SUFFIX[i] || LADDER_SUFFIX[LADDER_SUFFIX.length - 1]);
    return skill.levels[i].name;
  }

  w.CURRICULUM = {
    DOMAINS: DOMAINS, canDo: canDo,
    COLORS: COLORS, COUNTABLES: COUNTABLES, LETTERS: LETTERS,
    INITIAL_SOUND_WORDS: INITIAL_SOUND_WORDS, SIGHT_WORDS: SIGHT_WORDS,
    WORD_PICTURES: WORD_PICTURES,
    STRANDS: STRANDS, SKILLS: SKILLS, MASTERY: MASTERY,
    domain: function (id) {
      for (var i = 0; i < DOMAINS.length; i++) if (DOMAINS[i].id === id) return DOMAINS[i];
      return null;
    },
    skillsInDomain: function (id) {
      return SKILLS.filter(function (s) { return s.domain === id; });
    },
    skill: function (id) {
      for (var i = 0; i < SKILLS.length; i++) if (SKILLS[i].id === id) return SKILLS[i];
      return null;
    },
    strand: function (id) {
      for (var i = 0; i < STRANDS.length; i++) if (STRANDS[i].id === id) return STRANDS[i];
      return null;
    },
    skillsIn: function (strandId) {
      return SKILLS.filter(function (s) { return s.strand === strandId; });
    }
  };
})(window);
