// ═══════════════════════════════════════════════════════
// FORGE — Charts
// ═══════════════════════════════════════════════════════
const Charts = {
  _instances: {},

  destroyAll() {
    Object.values(this._instances).forEach(c => { try { c.destroy(); } catch(e) {} });
    this._instances = {};
  },

  render() {
    const hist = DB.getHistory();
    const wrap = document.getElementById('charts-wrap');
    this.destroyAll();

    if (!hist.length) {
      wrap.innerHTML = `<div class="empty-st" style="margin-top:2rem;">
        <div class="empty-ic">📈</div>
        <p style="font-size:.85rem;line-height:1.6;">Completa entrenamientos<br>para ver tus gráficas.</p>
      </div>`;
      return;
    }

    const exNames = [...new Set(
      hist.flatMap(w => w.exercises
        .filter(ex => ex.sets.some(s => s.done && s.kg))
        .map(ex => ex.name))
    )];

    const totalDates = hist.map(w =>
      new Date(w.startTime).toLocaleDateString('es', { day: 'numeric', month: 'short' }));
    const totalVols  = hist.map(w => {
      let v = 0;
      w.exercises.forEach(ex => ex.sets.forEach(s => {
        if (s.done) v += (parseFloat(s.kg) || 0) * (parseInt(s.reps) || 0);
      }));
      return v;
    });

    wrap.innerHTML = `
      <div class="sec-lbl">Rendimiento por ejercicio</div>
      <select class="ex-sel" id="ex-sel">
        ${exNames.map(n => `<option value="${n}">${n}</option>`).join('')}
      </select>
      <div class="ch-card"><div class="ch-title">Peso máximo por sesión</div><canvas id="c-kg" height="160"></canvas></div>
      <div class="ch-card"><div class="ch-title">Volumen por sesión (kg × reps)</div><canvas id="c-vl" height="160"></canvas></div>
      <div class="ch-card"><div class="ch-title">RPE promedio por sesión</div><canvas id="c-rp" height="160"></canvas></div>
      <div class="sec-lbl" style="margin-top:1rem;">Volumen total</div>
      <div class="ch-card"><div class="ch-title">kg totales por entrenamiento</div><canvas id="c-tv" height="160"></canvas></div>`;

    document.getElementById('ex-sel').addEventListener('change', () => this._renderExCharts());

    this._buildChart('c-tv', totalDates, totalVols, 'Volumen', '#e8ff47', true);
    if (exNames.length) this._renderExCharts();
  },

  _renderExCharts() {
    const name = document.getElementById('ex-sel')?.value;
    if (!name) return;
    const hist = DB.getHistory();
    const sess = hist.filter(w => w.exercises.some(ex => ex.name === name));
    const lbl  = sess.map(w =>
      new Date(w.startTime).toLocaleDateString('es', { day: 'numeric', month: 'short' }));

    const maxKg = sess.map(w => {
      const ex = w.exercises.find(e => e.name === name);
      return ex ? Math.max(0, ...ex.sets.filter(s => s.done && s.kg).map(s => parseFloat(s.kg) || 0)) : 0;
    });
    const vols = sess.map(w => {
      const ex = w.exercises.find(e => e.name === name);
      return ex ? ex.sets.filter(s => s.done)
        .reduce((a, s) => a + (parseFloat(s.kg) || 0) * (parseInt(s.reps) || 0), 0) : 0;
    });
    const rpes = sess.map(w => {
      const ex = w.exercises.find(e => e.name === name);
      if (!ex) return null;
      const vals = ex.sets.filter(s => s.done && s.rpe).map(s => parseFloat(s.rpe));
      return vals.length ? parseFloat((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;
    });

    ['c-kg', 'c-vl', 'c-rp'].forEach(id => {
      if (this._instances[id]) { try { this._instances[id].destroy(); } catch(e) {} delete this._instances[id]; }
    });
    this._buildChart('c-kg', lbl, maxKg, 'kg',     '#e8ff47');
    this._buildChart('c-vl', lbl, vols,  'Volumen', '#4ecdc4');
    this._buildChart('c-rp', lbl, rpes,  'RPE',     '#ff6b6b');
  },

  _buildChart(id, labels, data, label, color, fill = false) {
    const canvas = document.getElementById(id);
    if (!canvas) return;
    const ctx  = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 160);
    grad.addColorStop(0, color + '55');
    grad.addColorStop(1, color + '00');
    this._instances[id] = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets: [{
        label, data,
        borderColor: color,
        backgroundColor: fill ? grad : 'transparent',
        borderWidth: 2.5,
        pointBackgroundColor: color,
        pointBorderColor: '#080808',
        pointBorderWidth: 2,
        pointRadius: 5,
        fill, tension: .35
      }]},
      options: {
        responsive: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#181818', borderColor: '#2a2a2a', borderWidth: 1,
            titleColor: '#666', bodyColor: '#f0f0f0',
            titleFont: { family: 'DM Mono', size: 10 },
            bodyFont:  { family: 'Bebas Neue', size: 16 },
          }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#555', font: { family: 'DM Mono', size: 9 } } },
          y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#555', font: { family: 'DM Mono', size: 9 } } },
        }
      }
    });
  },
};
