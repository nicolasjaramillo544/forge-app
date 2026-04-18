// ═══════════════════════════════════════════════════════
// FORGE — Rest Timer
// ═══════════════════════════════════════════════════════
const Timer = {
  _interval: null,
  _total: 0,
  _left: 0,

  // Generate rest option list (10s increments, up to 15min)
  genOptions() {
    const opts = [];
    for (let s = 10; s <= 900; s += 10) {
      const m = Math.floor(s / 60), r = s % 60;
      opts.push({
        val: s,
        label: s < 60 ? s + 's' : (r === 0 ? m + 'min' : m + ':' + String(r).padStart(2, '0'))
      });
    }
    return opts;
  },

  format(s) {
    if (s < 60) return s + 's';
    const m = Math.floor(s / 60), r = s % 60;
    return r ? m + ':' + String(r).padStart(2, '0') + 'min' : m + 'min';
  },

  // Start timer — always starts minimized
  start(seconds, exerciseName) {
    clearInterval(this._interval);
    this._total = seconds;
    this._left  = seconds;
    document.getElementById('rf-ex').textContent = exerciseName;
    // Show mini, hide full
    document.getElementById('rf').classList.remove('show');
    document.getElementById('rm').classList.add('show');
    this._update();
    this._interval = setInterval(() => {
      this._left--;
      if (this._left <= 0) this._onEnd();
      else this._update();
    }, 1000);
  },

  adjust(delta) {
    this._left = Math.max(5, this._left + delta);
    if (this._left > this._total) this._total = this._left;
    this._update();
  },

  skip() {
    clearInterval(this._interval);
    document.getElementById('rf').classList.remove('show');
    document.getElementById('rm').classList.remove('show');
  },

  minimize() {
    document.getElementById('rf').classList.remove('show');
    document.getElementById('rm').classList.add('show');
  },

  maximize() {
    document.getElementById('rm').classList.remove('show');
    document.getElementById('rf').classList.add('show');
  },

  _update() {
    const m = Math.floor(this._left / 60), s = this._left % 60;
    const t = m + ':' + String(s).padStart(2, '0');
    document.getElementById('rf-t').textContent = t;
    document.getElementById('rm-t').textContent = t;
    const pct = (this._left / this._total * 100) + '%';
    document.getElementById('rf-f').style.width = pct;
    document.getElementById('rm-f').style.width = pct;
  },

  _onEnd() {
    this.skip();
    // Vibration
    try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 700]); } catch(e) {}
    // Audio alarm
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume().then(() => {
        [[880,0,.2,'square'],[880,.28,.2,'square'],[1100,.56,.18,'square'],[1320,.78,.4,'square']]
          .forEach(([f, t, d, tp]) => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.connect(g); g.connect(ctx.destination);
            o.type = tp; o.frequency.value = f;
            g.gain.setValueAtTime(0, ctx.currentTime + t);
            g.gain.linearRampToValueAtTime(.55, ctx.currentTime + t + .02);
            g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + t + d);
            o.start(ctx.currentTime + t);
            o.stop(ctx.currentTime + t + d + .05);
          });
      });
    } catch(e) {}
  },

  // Make mini timer draggable & clickable
  initDrag() {
    const el = document.getElementById('rm');
    let active = false, sx = 0, sy = 0, ox = 0, oy = 0, moved = false;

    const start = (e) => {
      if (e.target.closest('#btn-skip-mini')) return;
      const t = e.touches ? e.touches[0] : e;
      const rect = el.getBoundingClientRect();
      active = true;
      moved = false;
      sx = t.clientX;
      sy = t.clientY;
      ox = rect.left;
      oy = rect.top;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.style.left = ox + 'px';
      el.style.top = oy + 'px';
      el.style.transition = 'none';
    };

    const move = (e) => {
      if (!active) return;
      const t = e.touches ? e.touches[0] : e;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) moved = true;
      const nl = Math.max(0, Math.min(window.innerWidth - el.offsetWidth, ox + dx));
      const nt = Math.max(0, Math.min(window.innerHeight - el.offsetHeight, oy + dy));
      el.style.left = nl + 'px';
      el.style.top = nt + 'px';
      if (e.cancelable) e.preventDefault();
    };

    const end = () => {
      if (!active) return;
      active = false;
      el.style.transition = '';
      if (!moved) Timer.maximize();
    };

    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('mousedown', start);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('mousemove', move);
    document.addEventListener('touchend', end);
    document.addEventListener('mouseup', end);
  },
};
