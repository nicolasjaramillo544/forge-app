// ═══════════════════════════════════════════════════════
// FORGE — App Navigation & UI
// ═══════════════════════════════════════════════════════
const Nav = {
  show(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
  },

  goHome() {
    this.show('sc-home');
    Home.render();
    this._setTabActive('home');
  },

  _setTabActive(tab) {
    document.querySelectorAll('.ti[data-tab]').forEach(t =>
      t.classList.toggle('active', t.dataset.tab === tab));
  },
};

// ═══════════════════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════════════════
const Auth = {
  renderRecent() {
    const users = DB.getUsers();
    const el = document.getElementById('recent-u');
    if (!users.length) { el.innerHTML = ''; return; }
    el.innerHTML =
      '<div style="font-family:\'DM Mono\',monospace;font-size:.58rem;color:var(--muted);letter-spacing:2px;text-transform:uppercase;margin-bottom:.5rem;">Recientes</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:.3rem;">' +
      users.map(u => `<button class="user-chip" data-quick-login="${u}">${u}</button>`).join('') +
      '</div>';
  },

  login(name) {
    const n = name.trim().toLowerCase();
    if (!n) return;
    DB.setUser(n);
    DB.setJoined(n);
    DB.addUser(n);
    Nav.goHome();
  },

  logout() {
    if (!confirm('¿Cerrar sesión?')) return;
    DB.clearUser();
    document.getElementById('li').value = '';
    this.renderRecent();
    Nav.show('sc-login');
  },
};

// ═══════════════════════════════════════════════════════
// HOME
// ═══════════════════════════════════════════════════════
const Home = {
  render() {
    const u = DB.getUser();
    document.getElementById('h-user').textContent = u.toUpperCase();
    const h = new Date().getHours();
    document.getElementById('h-sub').textContent =
      (h < 12 ? 'Buenos días' : h < 18 ? 'Buenas tardes' : 'Buenas noches') + ' — ¿Listo para entrenar?';

    const routines = DB.getRoutines();
    const el = document.getElementById('rl');
    if (!routines.length) {
      el.innerHTML = `<div class="empty-st"><div class="empty-ic">📋</div>
        <p style="font-size:.85rem;line-height:1.6;">Sin rutinas aún.<br>Toca "＋ RUTINA" para crear una.</p></div>`;
      return;
    }
    el.innerHTML = routines.map((r, i) => `
      <div class="r-card">
        <div class="r-icon">${r.emoji || '🏋️'}</div>
        <div style="flex:1;cursor:pointer;" data-start-wk="${i}">
          <div style="font-weight:600;font-size:.95rem;margin-bottom:.15rem;">${r.name}</div>
          <div style="font-family:'DM Mono',monospace;font-size:.58rem;color:var(--muted);">${r.exercises.length} ejercicios</div>
        </div>
        <button class="tbtn red" style="height:30px;padding:0 .5rem;font-size:.6rem;" data-del-routine="${i}">✕</button>
        <div style="color:var(--muted);font-size:1rem;cursor:pointer;" data-start-wk="${i}">›</div>
      </div>`).join('');
  },

  deleteRoutine(i) {
    if (!confirm('¿Eliminar esta rutina?')) return;
    const r = DB.getRoutines();
    r.splice(i, 1);
    DB.saveRoutines(r);
    this.render();
  },
};

// ═══════════════════════════════════════════════════════
// CREATE ROUTINE
// ═══════════════════════════════════════════════════════
const CreateRoutine = {
  _tempEx: [],

  open() {
    this._tempEx = [];
    document.getElementById('rn').value = '';
    document.getElementById('re').value = '';
    this._render();
    Nav.show('sc-create');
  },

  _render() {
    const el = document.getElementById('ecl');
    if (!this._tempEx.length) {
      el.innerHTML = `<div class="empty-st" style="padding:1.5rem;"><p style="font-size:.85rem;">Agrega al menos un ejercicio.</p></div>`;
      return;
    }
    el.innerHTML = this._tempEx.map((ex, i) => `
      <div style="background:var(--s2);border:1px solid var(--b1);border-radius:10px;padding:.8rem 1rem;margin-bottom:.5rem;display:flex;align-items:center;gap:.7rem;">
        <div style="flex:1;">
          <div style="font-size:.9rem;font-weight:500;">${ex.name}</div>
          <div style="font-size:.67rem;color:var(--muted);font-family:'DM Mono',monospace;margin-top:.1rem;">
            ${ex.type}${ex.muscle ? ' · ' + ex.muscle : ''} · ${ex.defaultSets}s · ${Timer.format(ex.restSeconds)} · ${ex.unit}
          </div>
        </div>
        <button style="background:none;border:none;color:var(--acc2);cursor:pointer;font-size:1rem;" data-del-temp="${i}">✕</button>
      </div>`).join('');
  },

  addExercise(ex) {
    this._tempEx.push(ex);
    this._render();
  },

  removeTemp(i) {
    this._tempEx.splice(i, 1);
    this._render();
  },

  save() {
    const name = document.getElementById('rn').value.trim();
    if (!name) { alert('Ponle nombre a la rutina.'); return; }
    if (!this._tempEx.length) { alert('Agrega al menos un ejercicio.'); return; }
    const r = DB.getRoutines();
    r.push({
      id: Date.now(), name,
      emoji: document.getElementById('re').value.trim() || '🏋️',
      exercises: this._tempEx
    });
    DB.saveRoutines(r);
    Nav.goHome();
  },

  getTempEx() { return this._tempEx; },
};

// ═══════════════════════════════════════════════════════
// ADD EXERCISE MODAL
// ═══════════════════════════════════════════════════════
const AddExModal = {
  _addToWorkout: false,
  _selEx: null,
  _selUnit: 'kg',
  _selRest: 180,
  _tf: 'Todos',
  _mf: 'Todos',

  open(toWorkout) {
    this._addToWorkout = toWorkout;
    this._selEx = null; this._selUnit = 'kg'; this._selRest = 180;
    this._tf = 'Todos'; this._mf = 'Todos';
    document.getElementById('ex-q').value = '';
    document.getElementById('ac').classList.remove('show');
    document.getElementById('sel-box').style.display = 'none';
    document.getElementById('ex-sets').value = '3';
    document.getElementById('u-kg').classList.add('on');
    document.getElementById('u-lb').classList.remove('on');
    document.getElementById('addex-title').textContent = toWorkout ? 'AGREGAR AL ENTRENAMIENTO' : 'AGREGAR EJERCICIO';
    // Build filters
    document.getElementById('tf').innerHTML = EXERCISE_TYPES.map(t =>
      `<div class="chip ${t === 'Todos' ? 'on' : ''}" data-type-filter="${t}">${t}</div>`).join('');
    document.getElementById('mf').innerHTML = EXERCISE_MUSCLES.map(m =>
      `<div class="chip ${m === 'Todos' ? 'on' : ''}" data-muscle-filter="${m}">${m}</div>`).join('');
    // Build rest options
    document.getElementById('ro').innerHTML = Timer.genOptions().map(o =>
      `<div class="ro ${o.val === 180 ? 'on' : ''}" data-rest-val="${o.val}">${o.label}</div>`).join('');
    document.getElementById('addex-mo').classList.add('show');
    setTimeout(() => document.getElementById('ex-q').focus(), 300);
  },

  close() { document.getElementById('addex-mo').classList.remove('show'); },

  setTypeFilter(t, el) {
    this._tf = t;
    el.closest('.fr').querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
    el.classList.add('on');
    this._filter();
  },

  setMuscleFilter(m, el) {
    this._mf = m;
    el.closest('.fr').querySelectorAll('.chip').forEach(c => c.classList.remove('on'));
    el.classList.add('on');
    this._filter();
  },

  setRest(v, el) {
    this._selRest = v;
    document.querySelectorAll('.ro').forEach(o => o.classList.remove('on'));
    el.classList.add('on');
  },

  setUnit(u) {
    this._selUnit = u;
    document.getElementById('u-kg').classList.toggle('on', u === 'kg');
    document.getElementById('u-lb').classList.toggle('on', u === 'lb');
  },

  pickExercise(name, type, muscle) {
    this._selEx = { name, type, muscle };
    document.getElementById('ex-q').value = name;
    document.getElementById('ac').classList.remove('show');
    document.getElementById('sel-nm').textContent = name;
    document.getElementById('sel-tg').textContent = muscle + ' · ' + type;
    document.getElementById('sel-box').style.display = 'block';
  },

  confirm() {
    const q    = document.getElementById('ex-q').value.trim();
    const name = this._selEx ? this._selEx.name : q;
    if (!name) { alert('Escribe o selecciona un ejercicio.'); return; }
    const ex = {
      name, type: this._selEx?.type || 'Otro', muscle: this._selEx?.muscle || '',
      defaultSets: parseInt(document.getElementById('ex-sets').value) || 3,
      restSeconds: this._selRest, unit: this._selUnit
    };
    if (this._addToWorkout) { Workout.addExercise(ex); }
    else                    { CreateRoutine.addExercise(ex); }
    this.close();
  },

  _filter() {
    const q    = document.getElementById('ex-q').value.trim().toLowerCase();
    const ac   = document.getElementById('ac');
    const list = EXERCISE_LIBRARY.filter(ex =>
      (this._tf === 'Todos' || ex.type   === this._tf) &&
      (this._mf === 'Todos' || ex.muscle === this._mf) &&
      (!q || ex.name.toLowerCase().includes(q))
    ).slice(0, 12);

    if (!list.length && !q) { ac.classList.remove('show'); return; }
    if (!list.length) {
      ac.innerHTML = `<div class="ac-i" style="color:var(--muted);cursor:default;">
        Nuevo: "<strong style="color:var(--text)">${document.getElementById('ex-q').value}</strong>"</div>`;
      ac.classList.add('show'); return;
    }
    ac.innerHTML = list.map(ex =>
      `<div class="ac-i" data-pick-name="${ex.name}" data-pick-type="${ex.type}" data-pick-muscle="${ex.muscle}">
        <span>${ex.name}</span>
        <span class="ac-tags">${ex.muscle}<br>${ex.type}</span>
      </div>`).join('');
    ac.classList.add('show');
  },
};

// ═══════════════════════════════════════════════════════
// HISTORY PAGE
// ═══════════════════════════════════════════════════════
const History = {
  render() {
    const hist = DB.getHistory().slice().reverse();
    const el   = document.getElementById('hw');
    if (!hist.length) {
      el.innerHTML = `<div class="empty-st" style="margin-top:2rem;">
        <div class="empty-ic">📊</div><p style="font-size:.85rem;">Aún no tienes entrenamientos.</p></div>`;
      return;
    }
    el.innerHTML = hist.map(w => {
      const d    = new Date(w.startTime);
      const ds   = d.toLocaleDateString('es', { weekday: 'short', day: 'numeric', month: 'short', year: '2-digit' });
      const mins = Math.floor((w.durationSeconds || 0) / 60);
      let v = 0, s = 0;
      w.exercises.forEach(ex => ex.sets.forEach(st => {
        if (st.done) { s++; v += (parseFloat(st.kg) || 0) * (parseInt(st.reps) || 0); }
      }));
      return `<div class="hi-item">
        <div class="hi-top"><div class="hi-name">${w.routineName}</div><div class="hi-date">${ds}</div></div>
        <div class="hi-pills">
          <span class="hi-pill">⏱ ${mins}min</span>
          <span class="hi-pill">📋 ${s} series</span>
          <span class="hi-pill">⚖️ ${v.toLocaleString('es')} kg</span>
        </div>
      </div>`;
    }).join('');
  },
};

// ═══════════════════════════════════════════════════════
// PROFILE PAGE
// ═══════════════════════════════════════════════════════
const Profile = {
  render() {
    const u = DB.getUser(), h = DB.getHistory();
    const j = DB.getJoined(u);
    document.getElementById('p-av').textContent = u.slice(0, 2).toUpperCase();
    document.getElementById('p-nm').textContent = u.toUpperCase();
    document.getElementById('p-sn').textContent = j
      ? 'DESDE ' + new Date(j).toLocaleDateString('es', { month: 'long', year: 'numeric' }).toUpperCase() : '';
    let v = 0, s = 0;
    h.forEach(w => w.exercises.forEach(ex => ex.sets.forEach(st => {
      if (st.done) { s++; v += (parseFloat(st.kg) || 0) * (parseInt(st.reps) || 0); }
    })));
    document.getElementById('p-st').innerHTML = `
      <div class="st-box"><div class="st-v">${h.length}</div><div class="st-l">Entrenos</div></div>
      <div class="st-box"><div class="st-v">${s}</div><div class="st-l">Series</div></div>
      <div class="st-box"><div class="st-v">${(v / 1000).toFixed(1)}t</div><div class="st-l">Volumen</div></div>`;
  },
};

// ═══════════════════════════════════════════════════════
// GLOBAL EVENT DELEGATION — single source of truth
// All button clicks go through here. No inline onclick needed.
// ═══════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {

  // ── Tab navigation ──────────────────────────────────
  document.body.addEventListener('click', (e) => {
    // ── Tab navigation ──────────────────────────────────
    const tab = e.target.closest('.ti[data-tab]');
    if (tab) {
      e.preventDefault(); e.stopImmediatePropagation();
      const name = tab.dataset.tab;
      document.querySelectorAll('.ti').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
      const map = { home: 'sc-home', charts: 'sc-charts', history: 'sc-history', profile: 'sc-profile' };
      Nav.show(map[name]);
      if (name === 'home')    Home.render();
      if (name === 'charts')  Charts.render();
      if (name === 'history') History.render();
      if (name === 'profile') Profile.render();
      return;
    }

    // ── Logout ──────────────────────────────────────────
    if (e.target.closest('#logout-btn') || e.target.closest('#logout-btn2')) {
      e.preventDefault(); e.stopImmediatePropagation();
      Auth.logout();
      return;
    }

    // ── Cancel Workout ──────────────────────────────────
    if (e.target.closest('#btn-cancel-wk')) {
      e.preventDefault(); e.stopImmediatePropagation();
      Workout.cancel();
      return;
    }

    // ── Delete exercise during training ─────────────────────
    const delEx = e.target.closest('[data-action="del-ex"]');
    if (delEx) {
      e.preventDefault(); e.stopImmediatePropagation();
      Workout.removeExercise(parseInt(delEx.dataset.ei));
      return;
    }
  }, true);

  // ── Login ────────────────────────────────────────────
  document.getElementById('login-btn').addEventListener('click', () =>
    Auth.login(document.getElementById('li').value));
  document.getElementById('li').addEventListener('keydown', e => {
    if (e.key === 'Enter') Auth.login(e.target.value);
  });

  // ── Logout (delegated globally) ───────────────────────
  // ── Quick login chips ────────────────────────────────
  document.getElementById('recent-u').addEventListener('click', e => {
    const chip = e.target.closest('[data-quick-login]');
    if (chip) Auth.login(chip.dataset.quickLogin);
  });

  // ── Home: start workout, delete routine ─────────────
  document.getElementById('rl').addEventListener('click', e => {
    const startBtn = e.target.closest('[data-start-wk]');
    if (startBtn) { Workout.start(parseInt(startBtn.dataset.startWk)); return; }
    const delBtn = e.target.closest('[data-del-routine]');
    if (delBtn) Home.deleteRoutine(parseInt(delBtn.dataset.delRoutine));
  });

  // ── Create routine ───────────────────────────────────
  document.getElementById('btn-create').addEventListener('click', () => CreateRoutine.open());
  document.getElementById('btn-save-routine').addEventListener('click', () => CreateRoutine.save());
  document.getElementById('btn-back-create').addEventListener('click', () => Nav.goHome());
  document.getElementById('btn-add-ex-create').addEventListener('click', () => AddExModal.open(false));
  document.getElementById('ecl').addEventListener('click', e => {
    const del = e.target.closest('[data-del-temp]');
    if (del) CreateRoutine.removeTemp(parseInt(del.dataset.delTemp));
  });

  // ── Workout buttons ──────────────────────────────────
  document.getElementById('btn-add-ex-wk').addEventListener('click',  () => AddExModal.open(true));
  document.getElementById('btn-finish-wk').addEventListener('click',  () => Workout.showFinish());

  // ── Finish modal ─────────────────────────────────────
  document.getElementById('btn-save-wk').addEventListener('click',    () => Workout.save());
  document.getElementById('btn-keep-wk').addEventListener('click',    () =>
    document.getElementById('fin-mo').classList.remove('show'));

  // ── Rest timer buttons ───────────────────────────────
  document.getElementById('btn-adj-m30').addEventListener('click', () => Timer.adjust(-30));
  document.getElementById('btn-adj-m10').addEventListener('click', () => Timer.adjust(-10));
  document.getElementById('btn-adj-p10').addEventListener('click', () => Timer.adjust(10));
  document.getElementById('btn-adj-p30').addEventListener('click', () => Timer.adjust(30));
  document.getElementById('btn-minimize').addEventListener('click', () => Timer.minimize());
  document.getElementById('btn-skip-full').addEventListener('click', () => Timer.skip());
  document.getElementById('btn-skip-mini').addEventListener('click', e => { e.stopPropagation(); Timer.skip(); });

  // ── Add exercise modal ───────────────────────────────
  document.getElementById('btn-confirm-ex').addEventListener('click', () => AddExModal.confirm());
  document.getElementById('btn-cancel-ex').addEventListener('click',  () => AddExModal.close());
  document.getElementById('ex-q').addEventListener('input', () => AddExModal._filter());
  document.getElementById('u-kg').addEventListener('click', () => AddExModal.setUnit('kg'));
  document.getElementById('u-lb').addEventListener('click', () => AddExModal.setUnit('lb'));

  document.getElementById('tf').addEventListener('click', e => {
    const chip = e.target.closest('[data-type-filter]');
    if (chip) AddExModal.setTypeFilter(chip.dataset.typeFilter, chip);
  });
  document.getElementById('mf').addEventListener('click', e => {
    const chip = e.target.closest('[data-muscle-filter]');
    if (chip) AddExModal.setMuscleFilter(chip.dataset.muscleFilter, chip);
  });
  document.getElementById('ro').addEventListener('click', e => {
    const opt = e.target.closest('[data-rest-val]');
    if (opt) AddExModal.setRest(parseInt(opt.dataset.restVal), opt);
  });
  document.getElementById('ac').addEventListener('click', e => {
    const item = e.target.closest('[data-pick-name]');
    if (item) AddExModal.pickExercise(item.dataset.pickName, item.dataset.pickType, item.dataset.pickMuscle);
  });

  // ── Init draggable mini timer ────────────────────────
  Timer.initDrag();

  // ── Boot ─────────────────────────────────────────────
  Auth.renderRecent();
  if (DB.getUser()) Nav.goHome();
  else Nav.show('sc-login');
});
