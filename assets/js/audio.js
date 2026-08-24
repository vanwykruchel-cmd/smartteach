/* ==========================================================================
   SmartTeach — sound
   Speech for instructions and praise; short synthesised tones for feedback.
   Deliberately no failure buzzer: an error sound punishes trying, and these
   learners already hear enough of that.
   ========================================================================== */
(function (w) {
  'use strict';

  var synth = w.speechSynthesis || null;
  var voices = [];
  var ctx = null;
  var enabled = true;

  function loadVoices() { if (synth) voices = synth.getVoices() || []; }
  loadVoices();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);

  /* ---- voice selection ----
     The stock robotic voice undermines the whole thing, so voices are ranked
     rather than taken in whatever order the platform hands them over.
     The big win is the neural voices: on Windows/Edge these are the ones
     labelled "Natural", on Chrome the "Google" ones, on Apple "Siri"/premium.
     They are genuinely warm; everything else is a fallback. */
  var NAMED = [
    /* Windows + Edge neural — warm, natural, female */
    { re: /Microsoft (Aria|Jenny|Michelle|Ana).*Natural/i, score: 1000 },
    { re: /Microsoft (Sonia|Libby|Maisie).*Natural/i,      score: 990 },
    { re: /Microsoft (Natasha|Clara|Emily).*Natural/i,     score: 980 },
    { re: /Natural/i,                                      score: 700 },
    /* Chrome */
    { re: /Google UK English Female/i,                     score: 940 },
    { re: /Google US English/i,                            score: 900 },
    /* Apple */
    { re: /Siri.*(Female|Voice 1|Voice 4)/i,               score: 930 },
    { re: /\b(Samantha|Ava|Allison|Susan|Karen|Serena|Moira|Fiona|Tessa)\b/i, score: 880 },
    /* Android */
    { re: /en-(gb|us)-x-.*(female|network)/i,              score: 860 },
    /* Older Windows SAPI — usable but flatter */
    { re: /Microsoft (Zira|Hazel|Susan)/i,                 score: 600 },
    /* last resorts */
    { re: /female/i,                                       score: 500 }
  ];
  var AVOID = /(Male|David|Mark|George|Guy|Ryan|Daniel|Alex|Fred|Thomas|Oliver|Brian|Eric|Christopher|Roger|Steffan)/i;

  function scoreVoice(v) {
    var name = v.name || '';
    var lang = (v.lang || '').toLowerCase().replace('_', '-');
    if (lang.indexOf('en') !== 0) return -1;          // English only
    var s = 100;
    for (var i = 0; i < NAMED.length; i++) {
      if (NAMED[i].re.test(name)) { s = Math.max(s, NAMED[i].score); }
    }
    if (AVOID.test(name)) s -= 450;
    if (lang.indexOf('en-gb') === 0) s += 25;         // reads as gentler to most ears
    else if (lang.indexOf('en-us') === 0) s += 15;
    if (v.localService === false) s += 30;            // cloud voices are the good ones
    return s;
  }

  function englishVoices() {
    if (!voices.length) loadVoices();
    return voices
      .filter(function (v) { return (v.lang || '').toLowerCase().indexOf('en') === 0; })
      .map(function (v) { return { voice: v, score: scoreVoice(v) }; })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (x) { return x.voice; });
  }

  var chosenUri = null;   // set from the learner's settings

  function bestVoice() {
    if (!voices.length) loadVoices();
    if (chosenUri) {
      for (var i = 0; i < voices.length; i++) {
        if (voices[i].voiceURI === chosenUri) return voices[i];
      }
    }
    var ranked = englishVoices();
    return ranked[0] || voices[0] || null;
  }

  function say(text, opts) {
    if (!enabled || !synth || !text) return;
    opts = opts || {};
    try {
      if (!opts.queue) synth.cancel();
      var u = new w.SpeechSynthesisUtterance(text);
      var v = opts.voice || bestVoice();
      if (v) { u.voice = v; u.lang = v.lang; }
      /* Unhurried and a touch bright — friendly rather than sing-song.
         Neural voices already carry their own prosody, so they get pushed
         around less than the older robotic ones. */
      var natural = v && /Natural|Google|Siri/i.test(v.name || '');
      u.rate = opts.rate || (natural ? 0.95 : 0.88);
      u.pitch = opts.pitch || (natural ? 1.0 : 1.12);
      u.volume = 1;
      synth.speak(u);
    } catch (e) { /* no speech engine — the screen still says everything */ }
  }

  function stop() { if (synth) { try { synth.cancel(); } catch (e) {} } }

  /* ---- tones ---- */
  function audioCtx() {
    if (!enabled) return null;
    if (!ctx) {
      var AC = w.AudioContext || w.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, when, type, vol) {
    var c = audioCtx();
    if (!c) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(vol || 0.18, c.currentTime + (when || 0) + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (when || 0) + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + (when || 0));
    o.stop(c.currentTime + (when || 0) + dur + 0.02);
  }

  var PRAISE = ['Yes!', 'Well done!', 'That’s it!', 'Good job!', 'Perfect!', 'Nice work!', 'You got it!'];
  var ENCOURAGE = ['Try this one.', 'Have another go.', 'Let’s look again.', 'Nearly — try again.'];

  w.SOUND = {
    setEnabled: function (on) { enabled = !!on; if (!on) stop(); },
    isEnabled: function () { return enabled; },
    say: say,
    stop: stop,
    /* voice control, used by the settings screen */
    voices: englishVoices,
    setVoice: function (uri) { chosenUri = uri || null; },
    currentVoice: bestVoice,
    isNatural: function (v) { return !!(v && /Natural|Google|Siri|Online/i.test(v.name || '')); },
    onVoicesReady: function (fn) {
      if (voices.length) { fn(); return; }
      if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', function once() {
        synth.removeEventListener('voiceschanged', once);
        fn();
      });
      setTimeout(fn, 900);   // some engines never fire the event
    },
    /* rising two-note chime */
    correct: function () { tone(587.33, 0.12, 0, 'sine'); tone(880, 0.22, 0.11, 'sine'); },
    /* soft, neutral — a redirect, never a buzzer */
    tryAgain: function () { tone(392, 0.16, 0, 'sine', 0.12); },
    /* short fanfare for finishing a session */
    celebrate: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, 0.28, i * 0.11, 'triangle', 0.16); });
    },
    tap: function () { tone(660, 0.06, 0, 'square', 0.07); },
    praise: function () { return PRAISE[Math.floor(Math.random() * PRAISE.length)]; },
    encourage: function () { return ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)]; }
  };
})(window);
