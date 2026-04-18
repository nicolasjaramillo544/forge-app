// ═══════════════════════════════════════════════════════
// FORGE — Database (localStorage wrapper)
// ═══════════════════════════════════════════════════════
const DB = {
  _get(key) {
    try { return JSON.parse(localStorage.getItem(key)); }
    catch { return null; }
  },
  _set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },

  // Current user
  getUser()    { return this._get('fg_user'); },
  setUser(n)   { this._set('fg_user', n); },
  clearUser()  { this._set('fg_user', null); },

  // Joined date
  getJoined(u) { return this._get('fg_j_' + u); },
  setJoined(u) { if (!this.getJoined(u)) this._set('fg_j_' + u, new Date().toISOString()); },

  // Recent users list
  getUsers()   { return this._get('fg_users') || []; },
  addUser(n)   {
    const list = this.getUsers();
    if (!list.includes(n)) { list.push(n); this._set('fg_users', list); }
  },

  // Routines
  getRoutines()    { return this._get('fg_r_' + this.getUser()) || []; },
  saveRoutines(r)  { this._set('fg_r_' + this.getUser(), r); },

  // Workout history
  getHistory()     { return this._get('fg_h_' + this.getUser()) || []; },
  saveHistory(h)   { this._set('fg_h_' + this.getUser(), h); },
  addWorkout(w)    {
    const h = this.getHistory();
    h.push(w);
    this.saveHistory(h);
  },
};
