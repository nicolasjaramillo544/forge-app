// ═══════════════════════════════════════════════════════
// FORGE — Workout Engine
// ═══════════════════════════════════════════════════════
const Workout = {
  _wk: null,          // active workout object
  _interval: null,    // elapsed time interval
  _secs: 0,           // elapsed seconds

  get active() { return this._wk; },

  // ── START ──────────────────────────────────────────────
  start(routineIdx) {
    const r = DB.getRoutines()[routineIdx];
    this._wk = {
      routineId:   r.id,
      routineName: r.name,
      startTime:   new Date().toISOString(),
      exercises:   r.exercises.map(ex => ({
        ...ex,
        sets: Array.from({ length: ex.defaultSets }, () => ({
          kg: '', reps: '', rpe: '', done: false, unit: ex.unit || 'kg'
        }))
      }))
    };
    this._secs = 0;
    document.getElementById('wk-name').textContent = r.name;
    this._render();
    Nav.show('sc-workout');
    clearInterval(this._interval);
    this._interval = setInterval(() => {
      this._secs++;
      document.getElementById('wk-tmr').textContent =
        String(Math.floor(this._secs / 60)).padStart(2, '0') + ':' +
        String(this._secs % 60).padStart(2, '0');
    }, 1000);
  },

  // ── CANCEL ─────────────────────────────────────────────
  cancel() {
    if (!confirm('¿Cancelar el entrenamiento? Se perderán los datos.')) return;
    clearInterval(this._interval);
    Timer.skip();
    this._wk = null;
    this._secs = 0;
    Nav.goHome();
  },

  // ── FINISH ─────────────────────────────────────────────
  showFinish() {
    const stats = this._calcStats();
    const mins  = Math.floor(this._secs / 60);
    document.getElementById('fin-st').innerHTML = `
      <div class="m-stat"><div class="m-sv">${mins}</div><div class="m-sl">Min</div></div>
      <div class="m-stat"><div class="m-sv">${stats.sets}</div><div class="m-sl">Series</div></div>
      <div class="m-stat"><div class="m-sv">${stats.vol.toLocaleString('es')}</div><div class="m-sl">kg vol</div></div>`;
    document.getElementById('fin-mo').classList.add('show');
  },

  save() {
    clearInterval(this._interval);
    document.getElementById('fin-mo').classList.remove('show');
    Timer.skip();
    this._wk.endTime = new Date().toISOString();
    this._wk.durationSeconds = this._secs;
    DB.addWorkout(this._wk);
    this._wk = null;
    this._secs = 0;
    Nav.goHome();
  },

  // ── ADD / REMOVE EXERCISES ─────────────────────────────
  addExercise(ex) {
    if (!this._wk) return;
    this._wk.exercises.push({
      ...ex,
      sets: Array.from({ length: ex.defaultSets }, () => ({
        kg: '', reps: '', rpe: '', done: false, unit: ex.unit || 'kg'
      }))
    });
    this._render();
  },

  removeExercise(ei) {
    if (!this._wk) return;
    if (this._wk.exercises.length <= 1) { alert('Debe quedar al menos 1 ejercicio.'); return; }
    const name = this._wk.exercises[ei].name;
    if (!confirm('¿Quitar "' + name + '" del entrenamiento?')) return;
    this._wk.exercises.splice(ei, 1);
    this._render();
  },

  // ── SETS ───────────────────────────────────────────────
  addSet(ei) {
    if (!this._wk) return;
    const unit = this._wk.exercises[ei].unit || 'kg';
    this._wk.exercises[ei].sets.push({ kg: '', reps: '', rpe: '', done: false, unit });
    this._render();
  },

  removeSet(ei, si) {
    if (!this._wk) return;
    if (this._wk.exercises[ei].sets.length <= 1) { alert('Mínimo 1 serie.'); return; }
    this._wk.exercises[ei].sets.splice(si, 1);
    this._render();
  },

  // ── SET VALUES ─────────────────────────────────────────
  setVal(ei, si, field, val) {
    if (!this._wk) return;
    this._wk.exercises[ei].sets[si][field] = val;
    this._updateStats();
  },

  setUnit(ei, si, unit) {
    if (!this._wk) return;
    this._wk.exercises[ei].sets[si].unit = unit;
  },

  // Autofill: when first set's kg is set on blur, fill other empty sets
  autofillKg(ei, si, rawVal) {
    if (!this._wk || si !== 0 || !rawVal) return;
    const num = parseFloat(rawVal);
    if (isNaN(num)) return;
    this._wk.exercises[ei].sets.forEach((s, idx) => {
      if (idx > 0 && !s.done && (s.kg === '' || s.kg == null)) {
        s.kg = rawVal;
        const inp = document.getElementById(`k-${ei}-${idx}`);
        if (inp) inp.value = rawVal;
      }
    });
    this._wk.exercises[ei].sets[si].kg = rawVal;
  },

  // Click previous → autofill current set
  autofillFromPrev(ei, si, kg, reps) {
    if (!this._wk) return;
    this._wk.exercises[ei].sets[si].kg   = String(kg);
    this._wk.exercises[ei].sets[si].reps = String(reps);
    const ki = document.getElementById(`k-${ei}-${si}`);
    const ri = document.getElementById(`rp-${ei}-${si}`);
    if (ki) ki.value = kg;
    if (ri) ri.value = reps;
    this._updateStats();
  },

  // RPE selected → auto-check set
  onRpe(ei, si, val) {
    if (!this._wk || !val) return;
    this._wk.exercises[ei].sets[si].rpe = val;
    if (!this._wk.exercises[ei].sets[si].done) {
      this._wk.exercises[ei].sets[si].done = true;
      Timer.start(this._wk.exercises[ei].restSeconds, this._wk.exercises[ei].name);
      this._render();
    }
  },

  // Manual check button
  toggleCheck(ei, si) {
    if (!this._wk) return;
    this._wk.exercises[ei].sets[si].done = !this._wk.exercises[ei].sets[si].done;
    if (this._wk.exercises[ei].sets[si].done)
      Timer.start(this._wk.exercises[ei].restSeconds, this._wk.exercises[ei].name);
    this._render();
  },

  // Adjust rest time per exercise inline
  adjustRest(ei, delta) {
    if (!this._wk) return;
    this._wk.exercises[ei].restSeconds = Math.max(10, this._wk.exercises[ei].restSeconds + delta);
    const el = document.getElementById('rv-' + ei);
    if (el) el.textContent = Timer.format(this._wk.exercises[ei].restSeconds);
  },

  // ── HELPERS ────────────────────────────────────────────
  _calcStats() {
    let sets = 0, vol = 0;
    this._wk.exercises.forEach(ex =>
      ex.sets.forEach(s => {
        if (s.done) { sets++; vol += (parseFloat(s.kg) || 0) * (parseInt(s.reps) || 0); }
      }));
    return { sets, vol };
  },

  _updateStats() {
    const s = this._calcStats();
    document.getElementById('wk-s').textContent = s.sets;
    document.getElementById('wk-v').textContent = s.vol.toLocaleString('es') + ' kg';
  },

  _getPrev(exName, setIdx) {
    const hist = DB.getHistory();
    for (let i = hist.length - 1; i >= 0; i--) {
      const ex = hist[i].exercises.find(e => e.name === exName);
      if (ex && ex.sets[setIdx] && ex.sets[setIdx].kg && ex.sets[setIdx].reps)
        return { kg: parseFloat(ex.sets[setIdx].kg), reps: parseInt(ex.sets[setIdx].reps) };
    }
    return null;
  },

  // ── RENDER ─────────────────────────────────────────────
  _render() {
    if (!this._wk) return;
    document.getElementById('wk-ex').innerHTML = this._wk.exercises.map((ex, ei) => {
      const rows = ex.sets.map((s, si) => {
        const prev  = this._getPrev(ex.name, si);
        const pl    = prev ? `${prev.kg}×${prev.reps}` : '—';
        const pc    = prev ? 'pv' : 'pv empty';
        const pa    = prev ? `data-ei="${ei}" data-si="${si}" data-kg="${prev.kg}" data-reps="${prev.reps}" data-action="autofill"` : '';
        const u     = s.unit || ex.unit || 'kg';
        return `
          <tr class="${s.done ? 'dr' : ''}" id="r-${ei}-${si}">
            <td><span class="s-num ${s.done ? 'dn' : ''}">${si + 1}</span></td>
            <td><span class="${pc}" ${pa}>${pl}</span></td>
            <td>
              <input class="si ${s.done ? 'dn' : ''}" type="number" placeholder="—"
                value="${s.kg}" step="0.5" min="0" id="k-${ei}-${si}"
                data-ei="${ei}" data-si="${si}" data-action="kg-blur">
              <div class="um">
                <button class="${u === 'kg' ? 'on' : ''}" data-ei="${ei}" data-si="${si}" data-unit="kg" data-action="set-unit">kg</button>
                <button class="${u === 'lb' ? 'on' : ''}" data-ei="${ei}" data-si="${si}" data-unit="lb" data-action="set-unit">lb</button>
              </div>
            </td>
            <td><input class="si ${s.done ? 'dn' : ''}" type="number" placeholder="—"
              value="${s.reps}" min="0" id="rp-${ei}-${si}"
              data-ei="${ei}" data-si="${si}" data-action="reps-change"></td>
            <td><select class="rpe-s" id="rpe-${ei}-${si}"
              data-ei="${ei}" data-si="${si}" data-action="rpe-change">
              <option value="">—</option>
              ${[6,6.5,7,7.5,8,8.5,9,9.5,10].map(rv =>
                `<option ${s.rpe == rv ? 'selected' : ''} value="${rv}">${rv}</option>`).join('')}
            </select></td>
            <td><button class="chk ${s.done ? 'dn' : ''}"
              data-ei="${ei}" data-si="${si}" data-action="check">✓</button></td>
          </tr>`;
      }).join('');

      return `
        <div class="ex-blk" id="exb-${ei}">
          <div class="ex-hdr">
            <div style="flex:1;">
              <div class="ex-nm">${ex.name}</div>
              <div class="ex-meta">
                <span class="ex-tag">${ex.type || ''}</span>
                ${ex.muscle ? `<span class="ex-tag">· ${ex.muscle}</span>` : ''}
                <span class="ex-tag">· ⏱</span>
                <div class="ri-wrap">
                  <button class="ri-btn" data-ei="${ei}" data-delta="-10" data-action="adj-rest">−</button>
                  <span class="ri-val" id="rv-${ei}">${Timer.format(ex.restSeconds)}</span>
                  <button class="ri-btn" data-ei="${ei}" data-delta="10"  data-action="adj-rest">+</button>
                </div>
              </div>
            </div>
            <button class="ex-del" data-ei="${ei}" data-action="del-ex">✕ QUITAR</button>
          </div>
          <table class="sets-tbl">
            <tr><th>#</th><th>ANTERIOR</th><th>PESO</th><th>REPS</th><th>RPE</th><th>✓</th></tr>
            ${rows}
          </table>
          <button class="add-s-btn" data-ei="${ei}" data-action="add-set">＋ Agregar serie</button>
        </div>`;
    }).join('');

    this._attachEvents();
    this._initSwipe();
    this._updateStats();
  },

  // ── EVENT DELEGATION (no inline handlers) ──────────────
  _attachEvents() {
    const container = document.getElementById('wk-ex');
    // Remove old listener to avoid duplicates
    container.removeEventListener('click',  container._clickHandler);
    container.removeEventListener('change', container._changeHandler);
    container.removeEventListener('blur',   container._blurHandler, true);

    container._clickHandler = (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.dataset.action;
      const ei = parseInt(el.dataset.ei);
      const si = parseInt(el.dataset.si);
      if (action === 'del-ex')    this.removeExercise(ei);
      if (action === 'add-set')   this.addSet(ei);
      if (action === 'check')     this.toggleCheck(ei, si);
      if (action === 'adj-rest')  this.adjustRest(ei, parseInt(el.dataset.delta));
      if (action === 'set-unit') {
        const unit = el.dataset.unit;
        this.setUnit(ei, si, unit);
        el.closest('.um').querySelectorAll('button').forEach(b => b.classList.remove('on'));
        el.classList.add('on');
      }
      if (action === 'autofill')
        this.autofillFromPrev(ei, si, parseFloat(el.dataset.kg), parseInt(el.dataset.reps));
    };

    container._changeHandler = (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.dataset.action;
      const ei = parseInt(el.dataset.ei);
      const si = parseInt(el.dataset.si);
      if (action === 'reps-change') this.setVal(ei, si, 'reps', el.value);
      if (action === 'rpe-change')  this.onRpe(ei, si, el.value);
    };

    container._blurHandler = (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      if (el.dataset.action === 'kg-blur') {
        const ei = parseInt(el.dataset.ei);
        const si = parseInt(el.dataset.si);
        this.setVal(ei, si, 'kg', el.value);
        this.autofillKg(ei, si, el.value);
      }
    };

    container.addEventListener('click',  container._clickHandler);
    container.addEventListener('change', container._changeHandler);
    container.addEventListener('blur',   container._blurHandler, true);
  },

  // ── SWIPE TO DELETE SET ────────────────────────────────
  _initSwipe() {
    document.querySelectorAll('tr[id^="r-"]').forEach(row => {
      if (row._sw) return; row._sw = true;
      let sx = 0, sy = 0;
      row.addEventListener('touchstart', e => {
        sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      }, { passive: true });
      row.addEventListener('touchend', e => {
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (dx > 55 && Math.abs(dy) < 40) {
          const [, ei, si] = row.id.split('-').map(Number);
          row.style.background = 'rgba(255,77,46,.2)';
          setTimeout(() => this.removeSet(ei, si), 180);
        }
      }, { passive: true });
    });
  },
};
