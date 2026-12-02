(function () {
  'use strict';

  const { LEVELS, SCENARIOS } = window.PADEL;
  const NS = 'http://www.w3.org/2000/svg';
  const POINTS = { best: 3, ok: 1, bad: 0 };
  const VERDICT = { best: 'Great call', ok: 'Okay', bad: 'Not quite' };
  const UNLOCK_RATIO = 0.6;
  const STORE_KEY = 'padelplay.progress.v1';

  const COLS = [['L', 0, 10 / 3], ['M', 10 / 3, 20 / 3], ['R', 20 / 3, 10]];
  const ROWS = {
    opp: [['back', 0, 3.05], ['mid', 3.05, 7], ['net', 7, 10]],
    own: [['net', 10, 13], ['mid', 13, 16.95], ['back', 16.95, 20]],
  };
  const BALL_HEIGHT = { high: { y: -0.9, s: 1.3 }, mid: { y: -0.4, s: 1.08 }, low: { y: -0.1, s: 1 } };

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ progress
  function loadProgress() {
    try {
      const p = JSON.parse(localStorage.getItem(STORE_KEY));
      if (p && p.best) return p;
    } catch (e) { /* storage unavailable */ }
    return { best: {} };
  }
  let progress = loadProgress();
  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }

  const scenariosFor = (id) => SCENARIOS.filter((s) => s.level === id);
  const maxFor = (s) => s.steps.length * POINTS.best;
  const levelById = (id) => LEVELS.find((l) => l.id === id);

  function levelStats(id) {
    const list = scenariosFor(id);
    let got = 0, max = 0, done = 0;
    list.forEach((s) => {
      max += maxFor(s);
      if (progress.best[s.id] != null) { got += progress.best[s.id]; done++; }
    });
    return { got, max, done, total: list.length };
  }
  function isUnlocked(id) {
    const i = LEVELS.findIndex((l) => l.id === id);
    if (i <= 0) return true;
    const st = levelStats(LEVELS[i - 1].id);
    return st.done === st.total && st.got >= st.max * UNLOCK_RATIO;
  }

  // ------------------------------------------------------------------ zones
  function zoneAt(x, y) {
    if (x < 0 || x > 10 || y < 0 || y > 20) return null;
    const half = y < 10 ? 'opp' : 'own';
    const row = ROWS[half].find((r) => y >= r[1] && y <= r[2]);
    const col = COLS.find((c) => x >= c[1] && x <= c[2]);
    return { half, id: row[0] + '-' + col[0] };
  }
  function zoneRects(half) {
    const out = [];
    ROWS[half].forEach((r) => COLS.forEach((c) => {
      out.push({ id: r[0] + '-' + c[0], x: c[1], y: r[1], w: c[2] - c[1], h: r[2] - r[1] });
    }));
    return out;
  }
  function rateZone(step, id) {
    if (step.best.includes(id)) return 'best';
    if ((step.ok || []).includes(id)) return 'ok';
    return 'bad';
  }

  // ------------------------------------------------------------------ court svg
  const svg = $('#court');
  const layers = {};
  const playerEls = {};
  let ballEls = null;

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function marker(defs, id, cls) {
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 7, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0,0 L10,5 L0,10 z', class: cls }, m);
  }

  function buildCourt() {
    svg.setAttribute('viewBox', '-1.2 -1.5 12.4 23');
    const defs = el('defs', {}, svg);
    marker(defs, 'arrow-in', 'arrow-in');
    marker(defs, 'arrow-out', 'arrow-out');

    el('rect', { x: -1.2, y: -1.5, width: 12.4, height: 23, class: 'surround' }, svg);
    el('rect', { x: 0, y: 0, width: 10, height: 20, class: 'surface' }, svg);
    layers.tint = el('g', {}, svg);
    layers.zones = el('g', { class: 'zones' }, svg);

    const lines = el('g', { class: 'lines' }, svg);
    el('line', { x1: 0, y1: 3.05, x2: 10, y2: 3.05 }, lines);
    el('line', { x1: 0, y1: 16.95, x2: 10, y2: 16.95 }, lines);
    el('line', { x1: 5, y1: 3.05, x2: 5, y2: 16.95 }, lines);
    el('rect', { x: 0, y: 0, width: 10, height: 20, class: 'outline' }, lines);

    layers.grid = el('g', { class: 'grid' }, svg);

    const walls = el('g', {}, svg);
    // back glass
    el('line', { x1: -0.12, y1: -0.12, x2: 10.12, y2: -0.12, class: 'glass' }, walls);
    el('line', { x1: -0.12, y1: 20.12, x2: 10.12, y2: 20.12, class: 'glass' }, walls);
    // side glass (4 m from each back wall) and mesh in between
    [-0.12, 10.12].forEach((x) => {
      el('line', { x1: x, y1: -0.12, x2: x, y2: 4, class: 'glass' }, walls);
      el('line', { x1: x, y1: 16, x2: x, y2: 20.12, class: 'glass' }, walls);
      el('line', { x1: x, y1: 4, x2: x, y2: 16, class: 'mesh' }, walls);
    });

    // net
    el('line', { x1: -0.25, y1: 10, x2: 10.25, y2: 10, class: 'net-shadow' }, svg);
    el('line', { x1: -0.25, y1: 10, x2: 10.25, y2: 10, class: 'net' }, svg);
    el('circle', { cx: -0.25, cy: 10, r: 0.12, class: 'post' }, svg);
    el('circle', { cx: 10.25, cy: 10, r: 0.12, class: 'post' }, svg);

    const t1 = el('text', { x: 5, y: -0.62, class: 'side-label' }, svg);
    t1.textContent = "OPPONENTS' SIDE";
    const t2 = el('text', { x: 5, y: 21.05, class: 'side-label' }, svg);
    t2.textContent = 'YOUR SIDE';

    layers.marks = el('g', {}, svg);
    layers.traj = el('g', {}, svg);
    layers.players = el('g', {}, svg);

    const defsP = {
      opp1: { label: 'OPP', cls: 'p-opp' },
      opp2: { label: 'OPP', cls: 'p-opp' },
      partner: { label: 'P', cls: 'p-partner' },
      you: { label: 'YOU', cls: 'p-you' },
    };
    Object.keys(defsP).forEach((k) => {
      const g = el('g', { class: 'player ' + defsP[k].cls }, layers.players);
      if (k === 'you') el('circle', { r: 0.78, class: 'halo' }, g);
      el('circle', { r: 0.46, class: 'body' }, g);
      const t = el('text', { class: 'p-label' }, g);
      t.textContent = defsP[k].label;
      playerEls[k] = g;
    });

    const bg = el('g', { class: 'ball-g' }, svg);
    const shadow = el('ellipse', { rx: 0.2, ry: 0.11, class: 'ball-shadow' }, bg);
    const inner = el('g', { class: 'ball-lift' }, bg);
    el('circle', { r: 0.2, class: 'ball' }, inner);
    ballEls = { g: bg, shadow, inner };

    layers.ghost = el('g', { class: 'ghost' }, svg);
    layers.hit = el('rect', { x: -1.2, y: -1.5, width: 12.4, height: 23, class: 'hit-area' }, svg);

    layers.hit.addEventListener('pointermove', (e) => {
      if (!tapMode) return;
      const [x, y] = svgPoint(e);
      drawGhost(x, y);
    });
    layers.hit.addEventListener('pointerleave', () => { layers.ghost.innerHTML = ''; });
    layers.hit.addEventListener('click', (e) => {
      if (!tapMode) return;
      const [x, y] = svgPoint(e);
      handleTap(x, y);
    });
  }

  function svgPoint(evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [p.x, p.y];
  }
  const setPos = (node, p) => { node.style.transform = `translate(${p[0]}px, ${p[1]}px)`; };
  const pts = (arr) => arr.map((p) => p.join(',')).join(' ');

  // ------------------------------------------------------------------ scene
  let scene = null;

  function renderScene(instant) {
    if (instant) svg.classList.add('instant');
    Object.keys(playerEls).forEach((k) => {
      const p = scene.players[k];
      playerEls[k].style.display = p ? '' : 'none';
      if (p) setPos(playerEls[k], p);
    });

    const b = scene.ball;
    ballEls.g.style.display = b ? '' : 'none';
    layers.traj.innerHTML = '';
    if (b) {
      setPos(ballEls.g, b.pos);
      const h = BALL_HEIGHT[b.h || 'low'];
      ballEls.inner.style.transform = `translate(0px, ${h.y}px) scale(${h.s})`;
      if (b.trail) el('polyline', { points: pts(b.trail), class: 'trail-in', 'marker-end': 'url(#arrow-in)' }, layers.traj);
      if (b.predict) el('polyline', { points: pts(b.predict), class: 'predict', 'marker-end': 'url(#arrow-in)' }, layers.traj);
      if (b.shot) el('polyline', { points: pts(b.shot), class: 'trail-out', 'marker-end': 'url(#arrow-out)' }, layers.traj);
      (b.bounces || []).forEach((p) => {
        el('circle', { cx: p[0], cy: p[1], r: 0.22, class: 'bounce' }, layers.traj);
        el('circle', { cx: p[0], cy: p[1], r: 0.06, class: 'bounce-dot' }, layers.traj);
      });
    }

    if (instant) {
      svg.getBoundingClientRect();
      requestAnimationFrame(() => requestAnimationFrame(() => svg.classList.remove('instant')));
    }
  }

  function applyOverrides(over) {
    if (!over) return;
    if (over.players) Object.assign(scene.players, clone(over.players));
    if ('ball' in over) scene.ball = clone(over.ball);
  }

  function clearOverlays() {
    layers.zones.innerHTML = '';
    layers.grid.innerHTML = '';
    layers.tint.innerHTML = '';
    layers.marks.innerHTML = '';
    layers.ghost.innerHTML = '';
  }

  function drawGrid(half) {
    const y0 = half === 'opp' ? 0 : 10;
    el('rect', { x: 0, y: y0, width: 10, height: 10, class: 'half-tint' }, layers.tint);
    COLS.slice(1).forEach((c) => el('line', { x1: c[1], y1: y0, x2: c[1], y2: y0 + 10 }, layers.grid));
    ROWS[half].slice(1).forEach((r) => el('line', { x1: 0, y1: r[1], x2: 10, y2: r[1] }, layers.grid));
  }

  function revealZones(half, step) {
    layers.tint.innerHTML = '';
    zoneRects(half).forEach((z) => {
      el('rect', { x: z.x, y: z.y, width: z.w, height: z.h, class: 'zone z-' + rateZone(step, z.id) }, layers.zones);
    });
  }

  function drawGhost(x, y) {
    layers.ghost.innerHTML = '';
    if (tapMode === 'aim') {
      el('circle', { cx: x, cy: y, r: 0.42, class: 'ghost-ring' }, layers.ghost);
      el('line', { x1: x - 0.65, y1: y, x2: x + 0.65, y2: y, class: 'ghost-line' }, layers.ghost);
      el('line', { x1: x, y1: y - 0.65, x2: x, y2: y + 0.65, class: 'ghost-line' }, layers.ghost);
    } else {
      el('circle', { cx: x, cy: y, r: 0.46, class: 'ghost-player' }, layers.ghost);
      const from = scene.players[curStep().who || 'you'];
      el('line', { x1: from[0], y1: from[1], x2: x, y2: y, class: 'ghost-path' }, layers.ghost);
    }
  }

  // ------------------------------------------------------------------ game state
  const state = { levelId: null, list: [], sIdx: 0, stepIdx: 0, sPoints: 0, levelPoints: 0, answered: false, results: [] };
  let tapMode = null;
  const curScenario = () => state.list[state.sIdx];
  const curStep = () => curScenario().steps[state.stepIdx];

  // ------------------------------------------------------------------ views
  function showView(id) {
    ['home', 'game', 'summary'].forEach((v) => { $('#' + v).hidden = v !== id; });
    $('#topScore').textContent = '';
    window.scrollTo(0, 0);
  }

  function renderHome() {
    showView('home');
    const cards = LEVELS.map((lvl) => {
      const st = levelStats(lvl.id);
      const unlocked = isUnlocked(lvl.id);
      const pct = st.max ? Math.round((st.got / st.max) * 100) : 0;
      const prev = LEVELS[LEVELS.findIndex((l) => l.id === lvl.id) - 1];
      const status = !unlocked
        ? `Score ${Math.round(UNLOCK_RATIO * 100)}% in ${esc(prev.name)} to unlock`
        : st.done ? `Best: ${st.got} / ${st.max} pts · ${st.done}/${st.total} played` : `${st.total} situations`;
      return `
        <article class="level-card ${unlocked ? '' : 'locked'}">
          <div class="level-num">Level ${lvl.id}</div>
          <h3>${esc(lvl.name)}</h3>
          <p>${esc(lvl.blurb)}</p>
          <div class="meter" aria-hidden="true"><span style="width:${unlocked ? pct : 0}%"></span></div>
          <div class="level-foot">
            <span class="muted">${status}</span>
            <button class="btn ${unlocked ? 'primary' : ''}" data-level="${lvl.id}" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? (st.done ? 'Play again' : 'Play') : 'Locked'}
            </button>
          </div>
        </article>`;
    }).join('');
    $('#levelGrid').innerHTML = cards;
  }

  function startLevel(levelId) {
    state.levelId = levelId;
    state.list = scenariosFor(levelId);
    state.sIdx = 0;
    state.levelPoints = 0;
    state.wasUnlocked = LEVELS.map((l) => isUnlocked(l.id));
    showView('game');
    startScenario();
  }

  function startScenario() {
    const s = curScenario();
    state.stepIdx = 0;
    state.sPoints = 0;
    state.results = [];
    scene = clone(s.scene);
    clearOverlays();
    renderScene(true);
    showStep();
  }

  function stepHeading(step, i, n) {
    return `Step ${i + 1} of ${n} · ${esc(step.label || ({ aim: 'Where to hit', move: 'Where to move' }[step.type] || 'Decide'))}`;
  }

  function renderDots() {
    const s = curScenario();
    return `<div class="dots">${s.steps.map((st, i) => {
      const r = state.results[i];
      const cls = r ? 'd-' + r : i === state.stepIdx ? 'd-current' : '';
      return `<span class="dot ${cls}"></span>`;
    }).join('')}</div>`;
  }

  function panelHead() {
    const lvl = levelById(state.levelId);
    return `
      <div class="panel-head">
        <span class="pill">Level ${lvl.id} · ${esc(lvl.name)}</span>
        <span class="muted">Situation ${state.sIdx + 1} / ${state.list.length}</span>
      </div>`;
  }

  function updateTopScore() {
    $('#topScore').innerHTML = `<span class="muted">Points</span> <strong>${state.levelPoints + state.sPoints}</strong>`;
  }

  function showStep() {
    const s = curScenario();
    const step = curStep();
    state.answered = false;
    clearOverlays();
    if (scene.ball && scene.ball.shot) delete scene.ball.shot;
    applyOverrides(step.scene);
    renderScene(false);

    let body;
    if (step.type === 'choice') {
      body = `<div class="options">${step.options.map((o, i) =>
        `<button class="option" data-opt="${i}"><span class="key">${i + 1}</span><span>${esc(o.text)}</span></button>`
      ).join('')}</div>`;
    } else {
      body = `<div class="tap-hint"><span class="tap-icon" aria-hidden="true"></span>${
        step.type === 'aim' ? 'Tap the court where the ball should land.' : 'Tap the court where you should move to.'
      }</div>`;
    }

    $('#panel').innerHTML = `
      ${panelHead()}
      <h2>${esc(s.title)}</h2>
      <p class="setup">${esc(s.setup)}</p>
      ${renderDots()}
      <div class="step-card">
        <div class="step-label">${stepHeading(step, state.stepIdx, s.steps.length)}</div>
        ${step.context ? `<p class="context">${esc(step.context)}</p>` : ''}
        <p class="prompt">${esc(step.prompt)}</p>
        ${body}
      </div>
      <div id="feedback"></div>
      <div class="panel-actions">
        <button class="btn ghost" data-action="quit">Quit to levels</button>
        <button class="btn primary" id="continueBtn" hidden></button>
      </div>`;
    updateTopScore();

    if (step.type === 'choice') {
      tapMode = null;
      svg.classList.remove('interactive');
      $('#courtHint').textContent = '';
    } else {
      tapMode = step.type;
      svg.classList.add('interactive');
      drawGrid(step.type === 'aim' ? 'opp' : 'own');
      $('#courtHint').textContent = step.type === 'aim' ? 'Tap where the ball should land' : 'Tap where you should move';
    }
  }

  function answerChoice(i) {
    if (state.answered) return;
    const step = curStep();
    const opt = step.options[i];
    document.querySelectorAll('.option').forEach((b, j) => {
      b.disabled = true;
      const o = step.options[j];
      if (j === i) b.classList.add('chosen', 'r-' + o.rating);
      else if (o.rating === 'best') b.classList.add('reveal-best');
    });
    resolve(opt.rating, opt.feedback);
    if (step.after) setTimeout(() => { applyOverrides(step.after); renderScene(false); }, 300);
  }

  function handleTap(x, y) {
    if (state.answered) return;
    const step = curStep();
    tapMode = null;
    svg.classList.remove('interactive');
    layers.ghost.innerHTML = '';
    $('#courtHint').textContent = '';
    const hint = document.querySelector('.tap-hint');
    if (hint) hint.remove();

    let rating, text;
    if (step.type === 'aim') {
      const from = scene.players[step.hitter || 'you'];
      const z = zoneAt(x, y);
      if (!z) { rating = 'bad'; text = 'That\'s out! Keep the ball inside the court lines.'; }
      else if (z.half === 'own') { rating = 'bad'; text = 'That never makes it over the net. Aim for the opponents\' side.'; }
      else { rating = rateZone(step, z.id); text = step.feedback[rating]; }

      // fly the ball from the hitter to the target
      scene.ball = { pos: from, h: 'mid' };
      renderScene(true);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        scene.ball = { pos: [x, y], h: 'low', shot: [from, [x, y]] };
        renderScene(false);
      }));
      revealZones('opp', step);
      el('circle', { cx: x, cy: y, r: 0.32, class: 'landing r-' + rating }, layers.marks);
    } else {
      const who = step.who || 'you';
      const crossed = y < 10;
      const p = [clamp(x, 0.3, 9.7), clamp(y, 10.5, 19.7)];
      scene.players[who] = p;
      renderScene(false);
      if (crossed) { rating = 'bad'; text = 'You can\'t cross the net! Stay on your side of the court.'; }
      else { const z = zoneAt(p[0], p[1]); rating = rateZone(step, z.id); text = step.feedback[rating]; }
      revealZones('own', step);
    }
    resolve(rating, text, true);
    if (step.after) setTimeout(() => { applyOverrides(step.after); renderScene(false); }, 650);
  }

  function resolve(rating, text, showLegend) {
    state.answered = true;
    const pts = POINTS[rating];
    state.sPoints += pts;
    state.results[state.stepIdx] = rating;

    const legend = showLegend
      ? `<div class="legend-zones"><span class="lz lz-best"></span>Best <span class="lz lz-ok"></span>Okay <span class="lz lz-bad"></span>Avoid</div>`
      : '';
    $('#feedback').innerHTML = `
      <div class="feedback f-${rating}" role="status">
        <div class="f-head"><strong>${VERDICT[rating]}</strong><span class="f-pts">+${pts}</span></div>
        <p>${esc(text)}</p>
        ${legend}
      </div>`;
    const dots = document.querySelector('.dots');
    if (dots) dots.outerHTML = renderDots();
    updateTopScore();

    const last = state.stepIdx >= curScenario().steps.length - 1;
    const btn = $('#continueBtn');
    btn.textContent = last ? 'See result' : 'Next step';
    btn.hidden = false;
    btn.focus({ preventScroll: true });
    if (window.matchMedia('(max-width: 860px)').matches) {
      $('#feedback').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function nextStep() {
    state.stepIdx++;
    if (state.stepIdx >= curScenario().steps.length) finishScenario();
    else showStep();
  }

  function finishScenario() {
    const s = curScenario();
    const max = maxFor(s);
    const prev = progress.best[s.id];
    progress.best[s.id] = prev == null ? state.sPoints : Math.max(prev, state.sPoints);
    saveProgress();
    state.levelPoints += state.sPoints;
    const got = state.sPoints;
    state.lastGot = got;
    state.sPoints = 0;
    tapMode = null;
    svg.classList.remove('interactive');
    $('#courtHint').textContent = '';
    clearOverlays();

    const pct = got / max;
    const headline = pct === 1 ? 'Perfect read!' : pct >= 0.6 ? 'Nicely played' : 'Room to improve';
    const last = state.sIdx >= state.list.length - 1;
    $('#panel').innerHTML = `
      ${panelHead()}
      <h2>${esc(s.title)}</h2>
      <div class="result-card">
        <div class="result-score"><span>${got}</span> / ${max}</div>
        <div class="result-headline">${headline}</div>
        ${renderDots()}
      </div>
      <div class="tip">
        <div class="tip-label">Key takeaway</div>
        <p>${esc(s.tip)}</p>
      </div>
      <div class="panel-actions">
        <button class="btn ghost" data-action="retry">Try again</button>
        <button class="btn primary" id="continueBtn" data-action="${last ? 'level-done' : 'next-scenario'}">
          ${last ? 'Finish level' : 'Next situation'}
        </button>
      </div>`;
    updateTopScore();
    $('#continueBtn').focus({ preventScroll: true });
  }

  function finishLevel() {
    showView('summary');
    const lvl = levelById(state.levelId);
    const max = state.list.reduce((a, s) => a + maxFor(s), 0);
    const pct = Math.round((state.levelPoints / max) * 100);
    const msg = pct >= 85 ? 'Padel brain! You read these situations like a pro.'
      : pct >= 60 ? 'Solid decisions. Replay a few situations to sharpen up.'
        : 'Keep practising. The takeaways after each situation are worth a second read.';
    const idx = LEVELS.findIndex((l) => l.id === state.levelId);
    const next = LEVELS[idx + 1];
    const newlyUnlocked = next && isUnlocked(next.id) && !state.wasUnlocked[idx + 1];
    const nextUnlocked = next && isUnlocked(next.id);

    $('#summary').innerHTML = `
      <div class="summary-card">
        <div class="level-num">Level ${lvl.id} complete</div>
        <h2>${esc(lvl.name)}</h2>
        <div class="big-score"><span>${state.levelPoints}</span> / ${max} pts</div>
        <div class="meter big"><span style="width:${pct}%"></span></div>
        <p>${msg}</p>
        ${newlyUnlocked ? `<div class="unlock">Level ${next.id}: ${esc(next.name)} is now unlocked!</div>` : ''}
        ${next && !nextUnlocked ? `<p class="muted">Score ${Math.round(UNLOCK_RATIO * 100)}% across all of this level's situations to unlock ${esc(next.name)}. Your best score for each situation counts.</p>` : ''}
        <div class="summary-actions">
          <button class="btn ghost" data-action="home">All levels</button>
          <button class="btn" data-level="${lvl.id}">Replay level</button>
          ${nextUnlocked ? `<button class="btn primary" data-level="${next.id}">Play ${esc(next.name)}</button>` : ''}
        </div>
      </div>`;
  }

  // ------------------------------------------------------------------ events
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.level) return startLevel(Number(t.dataset.level));
    if (t.dataset.opt != null) return answerChoice(Number(t.dataset.opt));
    const a = t.dataset.action;
    if (a === 'home' || a === 'quit') return renderHome();
    if (a === 'retry') { state.levelPoints -= state.lastGot || 0; state.lastGot = 0; return startScenario(); }
    if (a === 'next-scenario') { state.sIdx++; return startScenario(); }
    if (a === 'level-done') return finishLevel();
    if (a === 'reset') {
      if (confirm('Reset all your progress?')) { progress = { best: {} }; saveProgress(); renderHome(); }
      return;
    }
    if (t.id === 'continueBtn' && !a) return nextStep();
  });

  document.addEventListener('keydown', (e) => {
    if ($('#game').hidden) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 9) {
      const b = document.querySelector(`.option[data-opt="${n - 1}"]`);
      if (b && !b.disabled) b.click();
    }
  });

  $('#homeBtn').addEventListener('click', renderHome);

  buildCourt();
  renderHome();
})();
