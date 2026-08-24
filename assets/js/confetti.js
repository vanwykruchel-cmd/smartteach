/* ==========================================================================
   SmartTeach — celebration
   Canvas confetti. Honours reduced-motion by simply not running, because for
   some of these learners a screenful of movement is aversive rather than fun.
   ========================================================================== */
(function (w, d) {
  'use strict';

  var canvas, ctx, parts = [], raf = null, dpr = 1;
  var COLORS = ['#E8A33D', '#5C8570', '#2E5266', '#BC5252', '#7A6696', '#1F6F78'];

  function ready() {
    canvas = d.getElementById('confetti');
    if (!canvas) return false;
    ctx = canvas.getContext('2d');
    resize();
    w.addEventListener('resize', resize);
    return true;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(w.devicePixelRatio || 1, 2);
    canvas.width = w.innerWidth * dpr;
    canvas.height = w.innerHeight * dpr;
    canvas.style.width = w.innerWidth + 'px';
    canvas.style.height = w.innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function quiet() {
    if (d.body && d.body.getAttribute('data-reduce-motion') === 'true') return true;
    return w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function burst(duration) {
    if (!canvas && !ready()) return;
    if (quiet()) return;
    var n = 90;
    var cx = w.innerWidth / 2;
    for (var i = 0; i < n; i++) {
      parts.push({
        x: cx + (Math.random() - 0.5) * w.innerWidth * 0.5,
        y: w.innerHeight * 0.32 + (Math.random() - 0.5) * 60,
        vx: (Math.random() - 0.5) * 7,
        vy: -6 - Math.random() * 7,
        g: 0.22 + Math.random() * 0.1,
        size: 6 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.24,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        life: 1
      });
    }
    if (!raf) tick();
    if (duration) setTimeout(function () { /* particles fade on their own */ }, duration);
  }

  function tick() {
    raf = w.requestAnimationFrame(tick);
    ctx.clearRect(0, 0, w.innerWidth, w.innerHeight);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.vy += p.g;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      if (p.y > w.innerHeight * 0.6) p.life -= 0.012;
      if (p.life <= 0 || p.y > w.innerHeight + 60) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    if (!parts.length) { w.cancelAnimationFrame(raf); raf = null; ctx.clearRect(0, 0, w.innerWidth, w.innerHeight); }
  }

  w.CONFETTI = { burst: burst };
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ready); else ready();
})(window, document);
