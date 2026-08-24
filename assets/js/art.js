/* ==========================================================================
   SmartTeach — illustration kit
   Every picture in the app is drawn here as SVG. No emoji: emoji change shape
   on every device, carry no house style, and read as clip-art.

   House style, applied to everything:
     · one viewBox (0 0 100 100), object sits on a soft ground shadow
     · flat fills, no gradients, one lighter highlight where it helps
     · rounded joins, generous corner radius, no hairlines
     · muted warm palette — cute without being loud, because a lot of these
       children are genuinely over-stimulated by saturated colour
     · faces sit high with wide-set eyes (the proportions that read as friendly)
   ========================================================================== */
(function (w, d) {
  'use strict';

  /* Muted illustration palette. Deliberately NOT the same as the colour-
     teaching palette — teaching colours must stay true and separable. */
  var P = {
    red: '#CE6B5C', rust: '#B4553F', orange: '#DE9450', amber: '#E5BC5C',
    green: '#6E9E70', deep: '#4F7A5C', teal: '#5E9C9C', blue: '#6B90BE',
    navy: '#3F5C86', purple: '#8F81B6', pink: '#DB9AAE', brown: '#A67E5C',
    bark: '#7D5B41', cream: '#F6EFE2', paper: '#FFFDF9', sand: '#E8D9BE',
    ink: '#3B4750', slate: '#5F7280', white: '#FFFFFF', shadow: 'rgba(59,71,80,.13)'
  };

  function ground(cy) {
    return '<ellipse cx="50" cy="' + (cy || 90) + '" rx="27" ry="5" fill="' + P.shadow + '"/>';
  }
  /* the standard friendly face */
  function face(cx, cy, spread, opts) {
    opts = opts || {};
    var r = opts.eye || 3.1;
    var s = spread || 9;
    var mouth = opts.mouth === false ? '' :
      '<path d="M' + (cx - 4.5) + ' ' + (cy + 6) + ' q4.5 4 9 0" stroke="' + P.ink +
      '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    var blush = opts.blush === false ? '' :
      '<ellipse cx="' + (cx - s - 5) + '" cy="' + (cy + 4) + '" rx="3.4" ry="2.2" fill="' + P.pink + '" opacity=".5"/>' +
      '<ellipse cx="' + (cx + s + 5) + '" cy="' + (cy + 4) + '" rx="3.4" ry="2.2" fill="' + P.pink + '" opacity=".5"/>';
    return blush +
      '<circle cx="' + (cx - s) + '" cy="' + cy + '" r="' + r + '" fill="' + P.ink + '"/>' +
      '<circle cx="' + (cx + s) + '" cy="' + cy + '" r="' + r + '" fill="' + P.ink + '"/>' +
      '<circle cx="' + (cx - s + 1) + '" cy="' + (cy - 1.1) + '" r="1.05" fill="' + P.white + '"/>' +
      '<circle cx="' + (cx + s + 1) + '" cy="' + (cy - 1.1) + '" r="1.05" fill="' + P.white + '"/>' +
      mouth;
  }

  /* ------------------------------------------------------------------ */
  var ART = {

    /* ---- things to count and name ---- */
    apple: ground(88) +
      '<path d="M50 30c-4-7-14-8-19-3-6 6-5 20 2 30 4 6 9 12 17 12s13-6 17-12c7-10 8-24 2-30-5-5-15-4-19 3z" fill="' + P.red + '"/>' +
      '<path d="M50 30c3-6 11-7 15-3-3 9-9 12-15 11z" fill="' + P.rust + '" opacity=".45"/>' +
      '<path d="M50 30V19" stroke="' + P.bark + '" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M51 22c6-8 15-8 17-6 1 3-5 10-14 9z" fill="' + P.green + '"/>' +
      '<ellipse cx="40" cy="46" rx="4.5" ry="6.5" fill="' + P.white + '" opacity=".3" transform="rotate(-20 40 46)"/>',

    star: ground(88) +
      '<path d="M50 18l9.3 18.8 20.7 3-15 14.6 3.6 20.6L50 65.3 31.4 75l3.6-20.6-15-14.6 20.7-3z" fill="' + P.amber + '" stroke="' + P.orange + '" stroke-width="3" stroke-linejoin="round"/>' +
      face(50, 47, 7, { eye: 2.6 }),

    fish: ground(88) +
      '<path d="M74 52c0-11-11-20-24-20S26 41 26 52s11 20 24 20 24-9 24-20z" fill="' + P.teal + '"/>' +
      '<path d="M74 52l16-12v24z" fill="' + P.blue + '"/>' +
      '<path d="M50 32c4 0 8 1 11 3-3 5-8 8-11 8s-8-3-11-8c3-2 7-3 11-3z" fill="' + P.blue + '" opacity=".5"/>' +
      '<circle cx="38" cy="48" r="4" fill="' + P.white + '"/><circle cx="37.4" cy="48" r="2.3" fill="' + P.ink + '"/>' +
      '<path d="M44 60q5 3 10 0" stroke="' + P.deep + '" stroke-width="2" fill="none" stroke-linecap="round"/>',

    car: ground(86) +
      '<rect x="18" y="52" width="64" height="20" rx="7" fill="' + P.blue + '"/>' +
      '<path d="M31 52l7-14a5 5 0 014-2h16a5 5 0 014 2l7 14z" fill="' + P.navy + '"/>' +
      '<path d="M36 50l5-10h7v10zM53 50V40h6l5 10z" fill="' + P.cream + '"/>' +
      '<circle cx="33" cy="72" r="9" fill="' + P.ink + '"/><circle cx="33" cy="72" r="3.6" fill="' + P.sand + '"/>' +
      '<circle cx="67" cy="72" r="9" fill="' + P.ink + '"/><circle cx="67" cy="72" r="3.6" fill="' + P.sand + '"/>' +
      '<rect x="72" y="56" width="8" height="5" rx="2.5" fill="' + P.amber + '"/>',

    flower: ground(88) +
      '<path d="M50 62V84" stroke="' + P.green + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M50 74c-8 0-13-5-13-9 7-2 13 3 13 9z" fill="' + P.deep + '"/>' +
      '<circle cx="50" cy="30" r="11" fill="' + P.pink + '"/><circle cx="33" cy="42" r="11" fill="' + P.pink + '"/>' +
      '<circle cx="67" cy="42" r="11" fill="' + P.pink + '"/><circle cx="39" cy="60" r="11" fill="' + P.pink + '"/>' +
      '<circle cx="61" cy="60" r="11" fill="' + P.pink + '"/>' +
      '<circle cx="50" cy="46" r="11.5" fill="' + P.amber + '"/>' +
      face(50, 44, 4.5, { eye: 2.1, blush: false }),

    bird: ground(88) +
      '<ellipse cx="50" cy="54" rx="22" ry="20" fill="' + P.amber + '"/>' +
      '<path d="M62 46c8-4 16-1 18 3-4 6-13 8-18 4z" fill="' + P.orange + '"/>' +
      '<path d="M28 62c-8 3-12 10-10 14 6 2 13-4 15-9z" fill="' + P.orange + '"/>' +
      '<path d="M30 48l-9 4 9 4z" fill="' + P.rust + '"/>' +
      face(52, 48, 7, { eye: 2.8, mouth: false }) +
      '<path d="M36 52l-8 3 8 3z" fill="' + P.rust + '"/>' +
      '<path d="M44 78h5m7 0h5" stroke="' + P.rust + '" stroke-width="3" stroke-linecap="round"/>',

    cookie: ground(88) +
      '<circle cx="50" cy="52" r="26" fill="' + P.sand + '"/>' +
      '<circle cx="50" cy="52" r="26" fill="none" stroke="' + P.brown + '" stroke-width="2.5" opacity=".4"/>' +
      '<circle cx="41" cy="43" r="4.2" fill="' + P.bark + '"/><circle cx="60" cy="46" r="3.6" fill="' + P.bark + '"/>' +
      '<circle cx="46" cy="61" r="3.8" fill="' + P.bark + '"/><circle cx="60" cy="62" r="3.2" fill="' + P.bark + '"/>' +
      '<circle cx="52" cy="34" r="2.6" fill="' + P.bark + '"/>',

    ball: ground(88) +
      '<circle cx="50" cy="52" r="26" fill="' + P.paper + '" stroke="' + P.slate + '" stroke-width="2.5"/>' +
      '<path d="M50 26l9 9-4 12h-10l-4-12z" fill="' + P.ink + '"/>' +
      '<path d="M24 52l12-4 8 9-4 12-12 1z" fill="' + P.ink + '" opacity=".82"/>' +
      '<path d="M76 52l-12-4-8 9 4 12 12 1z" fill="' + P.ink + '" opacity=".82"/>',

    butterfly: ground(88) +
      '<path d="M48 52C40 34 22 30 18 40s8 24 30 22z" fill="' + P.purple + '"/>' +
      '<path d="M52 52c8-18 26-22 30-12s-8 24-30 22z" fill="' + P.purple + '"/>' +
      '<path d="M48 54c-8 14-22 18-26 10s6-18 26-16z" fill="' + P.pink + '"/>' +
      '<path d="M52 54c8 14 22 18 26 10s-6-18-26-16z" fill="' + P.pink + '"/>' +
      '<rect x="47" y="34" width="6" height="42" rx="3" fill="' + P.bark + '"/>' +
      '<path d="M48 34c-3-6-8-8-10-7M52 34c3-6 8-8 10-7" stroke="' + P.bark + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>' +
      face(50, 42, 3.2, { eye: 1.8, blush: false, mouth: false }),

    balloon: '<path d="M50 62v22" stroke="' + P.slate + '" stroke-width="2" fill="none"/>' +
      '<path d="M50 84q6 4 0 8" stroke="' + P.slate + '" stroke-width="2" fill="none"/>' +
      '<ellipse cx="50" cy="38" rx="23" ry="27" fill="' + P.red + '"/>' +
      '<path d="M45 62h10l-5 6z" fill="' + P.rust + '"/>' +
      '<ellipse cx="41" cy="28" rx="5" ry="8" fill="' + P.white + '" opacity=".33" transform="rotate(-18 41 28)"/>' +
      face(50, 36, 7, { eye: 2.7 }),

    drop: ground(88) +
      '<path d="M50 18c12 16 20 26 20 36a20 20 0 11-40 0c0-10 8-20 20-36z" fill="' + P.blue + '"/>' +
      '<ellipse cx="41" cy="52" rx="4" ry="7" fill="' + P.white + '" opacity=".33"/>' +
      face(50, 56, 7, { eye: 2.7 }),

    pretzel: ground(88) +
      '<path d="M32 66c-10-4-12-18-4-26 9-8 20-2 22 8 2-10 13-16 22-8 8 8 6 22-4 26" fill="none" stroke="' + P.brown + '" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M32 66q18 10 36 0" fill="none" stroke="' + P.brown + '" stroke-width="9" stroke-linecap="round"/>' +
      '<circle cx="40" cy="44" r="1.7" fill="' + P.cream + '"/><circle cx="58" cy="42" r="1.7" fill="' + P.cream + '"/>' +
      '<circle cx="50" cy="68" r="1.7" fill="' + P.cream + '"/><circle cx="65" cy="58" r="1.7" fill="' + P.cream + '"/>',

    /* ---- word / picture vocabulary ---- */
    cat: ground(88) +
      '<path d="M28 34l-3-14 15 7zM72 34l3-14-15 7z" fill="' + P.brown + '"/>' +
      '<ellipse cx="50" cy="52" rx="26" ry="24" fill="' + P.brown + '"/>' +
      '<path d="M31 30l-2-11 12 6zM69 30l2-11-12 6z" fill="' + P.pink + '" opacity=".65"/>' +
      face(50, 48, 9) +
      '<path d="M50 56l-3.5 3h7z" fill="' + P.rust + '"/>' +
      '<path d="M22 52h-11M22 58h-11M78 52h11M78 58h11" stroke="' + P.bark + '" stroke-width="2" stroke-linecap="round"/>',

    dog: ground(88) +
      '<ellipse cx="26" cy="52" rx="9" ry="17" fill="' + P.bark + '"/>' +
      '<ellipse cx="74" cy="52" rx="9" ry="17" fill="' + P.bark + '"/>' +
      '<ellipse cx="50" cy="50" rx="25" ry="23" fill="' + P.brown + '"/>' +
      '<ellipse cx="50" cy="62" rx="13" ry="10" fill="' + P.sand + '"/>' +
      face(50, 45, 9, { mouth: false }) +
      '<ellipse cx="50" cy="58" rx="4.5" ry="3.4" fill="' + P.ink + '"/>' +
      '<path d="M50 61v4M50 65q-4 3-7 0M50 65q4 3 7 0" stroke="' + P.ink + '" stroke-width="2" fill="none" stroke-linecap="round"/>',

    sun: '<circle cx="50" cy="50" r="24" fill="' + P.amber + '"/>' +
      '<g stroke="' + P.orange + '" stroke-width="5" stroke-linecap="round">' +
      '<path d="M50 14v-8M50 86v8M14 50H6M86 50h8M24 24l-6-6M76 76l6 6M76 24l6-6M24 76l-6 6"/></g>' +
      face(50, 46, 8),

    bus: ground(86) +
      '<rect x="16" y="30" width="68" height="42" rx="9" fill="' + P.amber + '"/>' +
      '<rect x="22" y="38" width="16" height="14" rx="3" fill="' + P.cream + '"/>' +
      '<rect x="42" y="38" width="16" height="14" rx="3" fill="' + P.cream + '"/>' +
      '<rect x="62" y="38" width="16" height="14" rx="3" fill="' + P.cream + '"/>' +
      '<rect x="16" y="58" width="68" height="6" fill="' + P.orange + '"/>' +
      '<circle cx="32" cy="74" r="8" fill="' + P.ink + '"/><circle cx="32" cy="74" r="3.2" fill="' + P.sand + '"/>' +
      '<circle cx="68" cy="74" r="8" fill="' + P.ink + '"/><circle cx="68" cy="74" r="3.2" fill="' + P.sand + '"/>',

    cup: ground(88) +
      '<path d="M34 34h32l-4 44a6 6 0 01-6 5H44a6 6 0 01-6-5z" fill="' + P.red + '"/>' +
      '<rect x="30" y="27" width="40" height="9" rx="4.5" fill="' + P.rust + '"/>' +
      '<path d="M56 27V12" stroke="' + P.cream + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M40 46h20l-1 12H41z" fill="' + P.white + '" opacity=".28"/>',

    hat: ground(86) +
      '<ellipse cx="50" cy="70" rx="36" ry="9" fill="' + P.navy + '"/>' +
      '<path d="M32 70V38a18 12 0 0136 0v32z" fill="' + P.blue + '"/>' +
      '<rect x="31" y="58" width="38" height="9" fill="' + P.navy + '"/>',

    bed: ground(88) +
      '<rect x="16" y="44" width="10" height="38" rx="4" fill="' + P.bark + '"/>' +
      '<rect x="74" y="56" width="10" height="26" rx="4" fill="' + P.bark + '"/>' +
      '<rect x="20" y="58" width="60" height="16" rx="5" fill="' + P.blue + '"/>' +
      '<rect x="24" y="50" width="24" height="12" rx="5" fill="' + P.cream + '"/>' +
      '<path d="M50 58h30v16H50z" fill="' + P.navy + '" opacity=".35"/>',

    pig: ground(88) +
      '<path d="M26 30l-2 12 14-4zM74 30l2 12-14-4z" fill="' + P.pink + '"/>' +
      '<ellipse cx="50" cy="52" rx="26" ry="23" fill="' + P.pink + '"/>' +
      '<ellipse cx="50" cy="60" rx="12" ry="9" fill="' + P.red + '" opacity=".6"/>' +
      '<circle cx="46" cy="60" r="2.4" fill="' + P.rust + '"/><circle cx="54" cy="60" r="2.4" fill="' + P.rust + '"/>' +
      face(50, 45, 9, { mouth: false, blush: false }),

    box: '<path d="M22 40h56v40a4 4 0 01-4 4H26a4 4 0 01-4-4z" fill="' + P.brown + '"/>' +
      '<path d="M18 26h64v14H18z" fill="' + P.sand + '"/>' +
      '<path d="M44 26h12v58H44z" fill="' + P.bark + '" opacity=".45"/>' +
      '<path d="M18 26l10-10h44l10 10z" fill="' + P.brown + '" opacity=".6"/>',

    book: ground(88) +
      '<path d="M20 24h26a6 6 0 016 6v48a6 6 0 00-6-6H20z" fill="' + P.purple + '"/>' +
      '<path d="M80 24H54a6 6 0 00-6 6v48a6 6 0 016-6h26z" fill="' + P.navy + '"/>' +
      '<path d="M25 34h18M25 42h18M57 34h18M57 42h18" stroke="' + P.cream + '" stroke-width="2.6" stroke-linecap="round" opacity=".65"/>' +
      '<rect x="46" y="24" width="8" height="54" rx="2" fill="' + P.slate + '"/>',

    music: ground(88) +
      '<path d="M42 68V26l30-8v42" stroke="' + P.teal + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<ellipse cx="34" cy="70" rx="11" ry="8.5" fill="' + P.teal + '" transform="rotate(-18 34 70)"/>' +
      '<ellipse cx="64" cy="62" rx="11" ry="8.5" fill="' + P.teal + '" transform="rotate(-18 64 62)"/>' +
      '<path d="M42 34l30-8" stroke="' + P.deep + '" stroke-width="5" stroke-linecap="round"/>',

    leaf: ground(88) +
      '<path d="M50 82C26 70 20 44 34 26c20-6 38 8 40 26 2 16-10 26-24 30z" fill="' + P.green + '"/>' +
      '<path d="M50 82C40 60 38 40 34 26" stroke="' + P.deep + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M44 62l14-8M42 50l14-8M40 38l12-6" stroke="' + P.deep + '" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>',

    nest: ground(88) +
      '<ellipse cx="50" cy="62" rx="34" ry="20" fill="' + P.bark + '"/>' +
      '<ellipse cx="50" cy="57" rx="26" ry="13" fill="' + P.brown + '" opacity=".75"/>' +
      '<ellipse cx="40" cy="54" rx="9" ry="11" fill="' + P.cream + '"/>' +
      '<ellipse cx="58" cy="53" rx="9" ry="11" fill="' + P.cream + '"/>' +
      '<path d="M18 62q16-8 32-4M50 66q16-6 32 0" stroke="' + P.bark + '" stroke-width="3" fill="none" stroke-linecap="round"/>',

    mop: ground(88) +
      '<path d="M50 12v42" stroke="' + P.bark + '" stroke-width="6" stroke-linecap="round"/>' +
      '<path d="M30 54h40l-4 12H34z" fill="' + P.slate + '"/>' +
      '<path d="M34 66l-3 18M42 66l-2 18M50 66v18M58 66l2 18M66 66l3 18" stroke="' + P.sand + '" stroke-width="4.5" stroke-linecap="round"/>',

    rain: '<path d="M32 52a14 14 0 010-28 18 18 0 0134-6 13 13 0 012 26z" fill="' + P.slate + '" opacity=".9"/>' +
      '<path d="M36 62l-4 12M50 62l-4 12M64 62l-4 12" stroke="' + P.blue + '" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M43 80l-2 6M57 80l-2 6" stroke="' + P.blue + '" stroke-width="4" stroke-linecap="round" opacity=".6"/>',

    top: ground(88) +
      '<path d="M50 82L26 42h48z" fill="' + P.red + '"/>' +
      '<path d="M26 42h48l-6-10H32z" fill="' + P.amber + '"/>' +
      '<rect x="45" y="18" width="10" height="16" rx="5" fill="' + P.bark + '"/>' +
      '<path d="M38 52h24M42 62h16" stroke="' + P.rust + '" stroke-width="3" stroke-linecap="round" opacity=".55"/>',

    /* ---- AAC and reward vocabulary ---- */
    hand: ground(88) +
      '<path d="M34 46V26a5 5 0 0110 0v18M44 44V22a5 5 0 0110 0v22M54 44V26a5 5 0 0110 0v20M64 46V34a5 5 0 0110 0v26c0 14-10 24-24 24S30 74 30 60V48a5 5 0 0110 0z" fill="' + P.sand + '" stroke="' + P.brown + '" stroke-width="2.6" stroke-linejoin="round"/>',

    teddy: ground(88) +
      '<circle cx="28" cy="30" r="11" fill="' + P.brown + '"/><circle cx="72" cy="30" r="11" fill="' + P.brown + '"/>' +
      '<circle cx="28" cy="30" r="5" fill="' + P.pink + '" opacity=".6"/><circle cx="72" cy="30" r="5" fill="' + P.pink + '" opacity=".6"/>' +
      '<ellipse cx="50" cy="52" rx="25" ry="24" fill="' + P.brown + '"/>' +
      '<ellipse cx="50" cy="62" rx="12" ry="9" fill="' + P.sand + '"/>' +
      face(50, 46, 9, { mouth: false }) +
      '<ellipse cx="50" cy="58" rx="4" ry="3" fill="' + P.ink + '"/>' +
      '<path d="M50 61v4" stroke="' + P.ink + '" stroke-width="2" stroke-linecap="round"/>',

    train: ground(86) +
      '<rect x="20" y="46" width="42" height="26" rx="6" fill="' + P.red + '"/>' +
      '<rect x="62" y="34" width="20" height="38" rx="6" fill="' + P.rust + '"/>' +
      '<rect x="26" y="52" width="14" height="12" rx="3" fill="' + P.cream + '"/>' +
      '<rect x="66" y="40" width="12" height="12" rx="3" fill="' + P.cream + '"/>' +
      '<rect x="24" y="28" width="12" height="18" rx="4" fill="' + P.slate + '"/>' +
      '<ellipse cx="30" cy="24" rx="10" ry="6" fill="' + P.cream + '" opacity=".8"/>' +
      '<circle cx="34" cy="74" r="7" fill="' + P.ink + '"/><circle cx="54" cy="74" r="7" fill="' + P.ink + '"/>' +
      '<circle cx="72" cy="74" r="7" fill="' + P.ink + '"/>',

    bubbles: '<circle cx="38" cy="58" r="18" fill="' + P.teal + '" opacity=".42"/>' +
      '<circle cx="66" cy="44" r="13" fill="' + P.blue + '" opacity=".42"/>' +
      '<circle cx="58" cy="72" r="9" fill="' + P.purple + '" opacity=".42"/>' +
      '<circle cx="31" cy="50" r="5" fill="' + P.white + '" opacity=".7"/>' +
      '<circle cx="61" cy="39" r="3.4" fill="' + P.white + '" opacity=".7"/>',

    rainbow: '<path d="M12 76a38 38 0 0176 0" fill="none" stroke="' + P.red + '" stroke-width="9"/>' +
      '<path d="M21 76a29 29 0 0158 0" fill="none" stroke="' + P.amber + '" stroke-width="9"/>' +
      '<path d="M30 76a20 20 0 0140 0" fill="none" stroke="' + P.green + '" stroke-width="9"/>' +
      '<path d="M39 76a11 11 0 0122 0" fill="none" stroke="' + P.blue + '" stroke-width="9"/>',

    /* ---- learner avatars ---- */
    fox: '<path d="M24 28l2 18 14-8zM76 28l-2 18-14-8z" fill="' + P.orange + '"/>' +
      '<path d="M50 76c-16 0-27-12-27-26 0-9 6-16 14-19 5-2 8-3 13-3s8 1 13 3c8 3 14 10 14 19 0 14-11 26-27 26z" fill="' + P.orange + '"/>' +
      '<path d="M50 76c-8 0-15-4-19-11 5-4 12-6 19-6s14 2 19 6c-4 7-11 11-19 11z" fill="' + P.cream + '"/>' +
      face(50, 44, 10, { mouth: false }) +
      '<path d="M50 60l-4 4h8z" fill="' + P.ink + '"/>',
    panda: '<circle cx="26" cy="26" r="11" fill="' + P.ink + '"/><circle cx="74" cy="26" r="11" fill="' + P.ink + '"/>' +
      '<circle cx="50" cy="52" r="27" fill="' + P.paper + '" stroke="' + P.sand + '" stroke-width="2"/>' +
      '<ellipse cx="38" cy="46" rx="8" ry="10" fill="' + P.ink + '"/><ellipse cx="62" cy="46" rx="8" ry="10" fill="' + P.ink + '"/>' +
      '<circle cx="38" cy="46" r="3.4" fill="' + P.white + '"/><circle cx="62" cy="46" r="3.4" fill="' + P.white + '"/>' +
      '<ellipse cx="50" cy="60" rx="5" ry="3.6" fill="' + P.ink + '"/>' +
      '<path d="M50 64q-5 5-9 1M50 64q5 5 9 1" stroke="' + P.ink + '" stroke-width="2" fill="none" stroke-linecap="round"/>',
    koala: '<circle cx="22" cy="42" r="14" fill="' + P.slate + '"/><circle cx="78" cy="42" r="14" fill="' + P.slate + '"/>' +
      '<circle cx="22" cy="42" r="7" fill="' + P.pink + '" opacity=".55"/><circle cx="78" cy="42" r="7" fill="' + P.pink + '" opacity=".55"/>' +
      '<ellipse cx="50" cy="52" rx="25" ry="24" fill="' + P.slate + '"/>' +
      face(50, 46, 9, { mouth: false }) +
      '<ellipse cx="50" cy="60" rx="7" ry="5.5" fill="' + P.ink + '"/>',
    lion: '<circle cx="50" cy="50" r="32" fill="' + P.orange + '"/>' +
      '<circle cx="50" cy="50" r="24" fill="' + P.amber + '"/>' +
      face(50, 45, 9, { mouth: false }) +
      '<path d="M50 57l-4 4h8z" fill="' + P.rust + '"/>' +
      '<path d="M50 61v4M50 65q-5 4-9 0M50 65q5 4 9 0" stroke="' + P.rust + '" stroke-width="2" fill="none" stroke-linecap="round"/>',
    penguin: '<ellipse cx="50" cy="54" rx="24" ry="27" fill="' + P.navy + '"/>' +
      '<ellipse cx="50" cy="60" rx="15" ry="20" fill="' + P.paper + '"/>' +
      face(50, 44, 8, { mouth: false, blush: false }) +
      '<path d="M50 52l-6 5h12z" fill="' + P.amber + '"/>' +
      '<path d="M38 80l-8 4M62 80l8 4" stroke="' + P.amber + '" stroke-width="4" stroke-linecap="round"/>',
    turtle: ground(88) +
      '<ellipse cx="50" cy="56" rx="28" ry="21" fill="' + P.green + '"/>' +
      '<path d="M50 36v40M28 52h44M34 44l32 20M66 44L34 64" stroke="' + P.deep + '" stroke-width="2.6" opacity=".55"/>' +
      '<circle cx="76" cy="46" r="10" fill="' + P.teal + '"/>' +
      '<circle cx="79" cy="44" r="2.4" fill="' + P.ink + '"/>',
    owl: '<ellipse cx="50" cy="52" rx="26" ry="27" fill="' + P.brown + '"/>' +
      '<path d="M28 32l6-12 8 8zM72 32l-6-12-8 8z" fill="' + P.bark + '"/>' +
      '<circle cx="38" cy="46" r="11" fill="' + P.cream + '"/><circle cx="62" cy="46" r="11" fill="' + P.cream + '"/>' +
      '<circle cx="38" cy="46" r="5" fill="' + P.ink + '"/><circle cx="62" cy="46" r="5" fill="' + P.ink + '"/>' +
      '<path d="M50 56l-5 6h10z" fill="' + P.amber + '"/>',
    bee: ground(88) +
      '<ellipse cx="50" cy="56" rx="22" ry="18" fill="' + P.amber + '"/>' +
      '<path d="M42 40v32M56 41v30" stroke="' + P.ink + '" stroke-width="7"/>' +
      '<ellipse cx="34" cy="34" rx="12" ry="8" fill="' + P.cream + '" opacity=".75" transform="rotate(-25 34 34)"/>' +
      '<ellipse cx="66" cy="34" rx="12" ry="8" fill="' + P.cream + '" opacity=".75" transform="rotate(25 66 34)"/>' +
      face(50, 54, 7, { eye: 2.6 }),
    dino: ground(88) +
      '<path d="M26 74c-4-16 4-32 20-36 14-4 26 4 28 16 2 12-6 20-16 22z" fill="' + P.green + '"/>' +
      '<path d="M40 38l4-10 5 9 5-9 5 9 5-8 3 10z" fill="' + P.deep + '"/>' +
      '<circle cx="60" cy="52" r="3.4" fill="' + P.ink + '"/>' +
      '<path d="M56 62q6 3 11-1" stroke="' + P.deep + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    octopus: '<path d="M50 20c15 0 26 12 26 26v14H24V46c0-14 11-26 26-26z" fill="' + P.purple + '"/>' +
      '<path d="M24 60c0 8-3 12-6 16 6 2 10-2 12-8M38 60c0 10-2 14-4 18 6 1 9-4 10-10M62 60c0 10 2 14 4 18-6 1-9-4-10-10M76 60c0 8 3 12 6 16-6 2-10-2-12-8" fill="' + P.purple + '"/>' +
      face(50, 44, 10),
    rocket: '<path d="M50 14c12 10 18 24 18 38l-6 14H38l-6-14c0-14 6-28 18-38z" fill="' + P.paper + '" stroke="' + P.slate + '" stroke-width="2.5"/>' +
      '<circle cx="50" cy="40" r="8" fill="' + P.blue + '"/>' +
      '<path d="M38 56l-12 14 12-2zM62 56l12 14-12-2z" fill="' + P.red + '"/>' +
      '<path d="M44 66h12l-6 18z" fill="' + P.orange + '"/>',

    /* ---- section marks (strands and reporting domains) ---- */
    'mark-talk': '<path d="M18 26h64a8 8 0 018 8v30a8 8 0 01-8 8H46L28 84V72h-10a8 8 0 01-8-8V34a8 8 0 018-8z" fill="' + P.teal + '"/>' +
      '<circle cx="34" cy="49" r="5" fill="' + P.cream + '"/><circle cx="50" cy="49" r="5" fill="' + P.cream + '"/><circle cx="66" cy="49" r="5" fill="' + P.cream + '"/>',
    'mark-listen': '<path d="M40 22c16 0 26 11 26 25 0 12-8 16-8 26 0 6-5 9-11 9-9 0-15-7-15-17 0-8-8-12-8-24 0-11 6-19 16-19z" fill="' + P.purple + '"/>' +
      '<path d="M42 44a8 8 0 0112 6c0 6-6 7-6 12" stroke="' + P.cream + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
      '<path d="M72 34a24 24 0 010 32M82 26a36 36 0 010 48" stroke="' + P.purple + '" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>',
    'mark-match': '<rect x="14" y="20" width="40" height="40" rx="8" fill="' + P.red + '" opacity=".85"/>' +
      '<rect x="46" y="40" width="40" height="40" rx="8" fill="' + P.amber + '" opacity=".9"/>' +
      '<path d="M32 40l6 6 12-13" stroke="' + P.cream + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    'mark-count': '<rect x="14" y="52" width="24" height="30" rx="5" fill="' + P.amber + '"/>' +
      '<rect x="38" y="36" width="24" height="46" rx="5" fill="' + P.orange + '"/>' +
      '<rect x="62" y="20" width="24" height="62" rx="5" fill="' + P.rust + '"/>' +
      '<path d="M20 66h12M44 52h12M68 36h12" stroke="' + P.cream + '" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>',
    'mark-paint': '<path d="M50 16c19 0 34 13 34 30 0 11-9 15-16 15h-7c-5 0-8 3-8 7 0 3 2 5 2 8 0 4-3 8-9 8-16 0-30-15-30-34S31 16 50 16z" fill="' + P.cream + '" stroke="' + P.sand + '" stroke-width="2"/>' +
      '<circle cx="36" cy="36" r="6" fill="' + P.red + '"/><circle cx="56" cy="30" r="6" fill="' + P.blue + '"/>' +
      '<circle cx="70" cy="46" r="6" fill="' + P.amber + '"/><circle cx="32" cy="56" r="6" fill="' + P.green + '"/>',

    /* Shown when there is no connection. Sad, but not distressed — a child
       should read this as "not now" rather than "something is wrong". */
    sad: ground(90) +
      '<circle cx="50" cy="48" r="32" fill="' + P.amber + '"/>' +
      '<circle cx="38" cy="42" r="4.2" fill="' + P.ink + '"/>' +
      '<circle cx="62" cy="42" r="4.2" fill="' + P.ink + '"/>' +
      '<circle cx="39.4" cy="40.6" r="1.5" fill="' + P.white + '"/>' +
      '<circle cx="63.4" cy="40.6" r="1.5" fill="' + P.white + '"/>' +
      '<path d="M31 32q6-5 12-1M57 31q6-4 12 1" stroke="' + P.rust + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M39 66q11-9 22 0" stroke="' + P.ink + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
      '<ellipse cx="28" cy="54" rx="4" ry="2.6" fill="' + P.pink + '" opacity=".45"/>' +
      '<ellipse cx="72" cy="54" rx="4" ry="2.6" fill="' + P.pink + '" opacity=".45"/>',

    /* ---- interface marks ---- */
    speaker: '<path d="M22 40h14l18-16v52L36 60H22z" fill="' + P.slate + '"/>' +
      '<path d="M64 36a22 22 0 010 28M72 28a34 34 0 010 44" stroke="' + P.slate + '" stroke-width="6" fill="none" stroke-linecap="round"/>',
    token: '<path d="M50 20l8.6 17.4 19.2 2.8-13.9 13.5 3.3 19.1L50 63.8 32.8 72.8l3.3-19.1-13.9-13.5 19.2-2.8z" fill="' + P.amber + '" stroke="' + P.orange + '" stroke-width="3" stroke-linejoin="round"/>',
    tick: '<path d="M24 52l18 18 34-38" stroke="' + P.green + '" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    pause: '<rect x="30" y="26" width="14" height="48" rx="6" fill="' + P.slate + '"/><rect x="56" y="26" width="14" height="48" rx="6" fill="' + P.slate + '"/>',
    blank: '<rect x="24" y="24" width="52" height="52" rx="10" fill="' + P.sand + '" opacity=".55"/>'
  };

  /* Aliases so content files can use natural words. */
  var ALIAS = {
    water: 'drop', snack: 'pretzel', play: 'teddy', help: 'hand',
    bell: 'music', toy: 'teddy', outside: 'leaf', 'break': 'pause'
  };

  function key(name) {
    var k = String(name || '').toLowerCase();
    if (ART[k]) return k;
    if (ALIAS[k] && ART[ALIAS[k]]) return ALIAS[k];
    return 'blank';
  }

  /* Returns an <svg> string. `title` gives it an accessible name; omit it for
     decorative use and the SVG is hidden from screen readers instead. */
  function svg(name, opts) {
    opts = opts || {};
    var k = key(name);
    var cls = 'art' + (opts.cls ? ' ' + opts.cls : '');
    var a11y = opts.title
      ? ' role="img" aria-label="' + String(opts.title).replace(/"/g, '&quot;') + '"'
      : ' aria-hidden="true" focusable="false"';
    return '<svg class="' + cls + '" viewBox="0 0 100 100"' + a11y +
      (opts.style ? ' style="' + opts.style + '"' : '') + '>' + ART[k] + '</svg>';
  }

  function node(name, opts) {
    var wrap = d.createElement('span');
    wrap.className = 'art-wrap';
    wrap.innerHTML = svg(name, opts);
    return wrap.firstChild;
  }

  function has(name) { return !!ART[String(name || '').toLowerCase()] || !!ALIAS[String(name || '').toLowerCase()]; }

  w.ART = { svg: svg, node: node, has: has, keys: Object.keys(ART), PALETTE: P };
})(window, document);
