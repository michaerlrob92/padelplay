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
  // how far the ball is drawn above its shadow (metres-ish) for each height label
  const LIFT = { high: 0.9, mid: 0.4, low: 0.1 };
  const liftFor = (h) => LIFT[h || 'low'];
  // extra arc height on the first leg of a shot, by shot height
  const ARC = { high: 2.4, mid: 0.6, low: 0.3 };
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ------------------------------------------------------------------ progress
  const DEFAULT_SETTINGS = { side: 'right', hand: 'right', partnerHand: 'right' };
  function loadProgress() {
    try {
      const p = JSON.parse(localStorage.getItem(STORE_KEY));
      if (p && p.best) { p.settings = Object.assign({}, DEFAULT_SETTINGS, p.settings); return p; }
    } catch (e) { /* storage unavailable */ }
    return { best: {}, settings: Object.assign({}, DEFAULT_SETTINGS) };
  }
  let progress = loadProgress();
  function saveProgress() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }

  const scenariosFor = (id) => SCENARIOS.filter((s) => s.level === id);

  // ------------------------------------------------------------------ side mirroring
  // Scenarios are written with you on the right. Playing on the left mirrors every
  // coordinate (x -> 10 - x), swaps L/R zones and flips {left}/{right} words.
  const ZONE_RE = /^(back|mid|net)-([LMR])$/;
  const SIDE_NAME = { right: 'Right side', left: 'Left side' };
  function mirrorDeep(v, mirror) {
    if (Array.isArray(v)) {
      if (v.length >= 2 && typeof v[0] === 'number' && typeof v[1] === 'number') {
        return mirror ? [Math.round((10 - v[0]) * 100) / 100, ...v.slice(1)] : v.slice();
      }
      return v.map((x) => mirrorDeep(x, mirror));
    }
    if (v && typeof v === 'object') {
      const o = {};
      for (const k in v) o[k] = mirrorDeep(v[k], mirror);
      return o;
    }
    if (typeof v === 'string') {
      const m = mirror && v.match(ZONE_RE);
      if (m) return m[1] + '-' + { L: 'R', R: 'L', M: 'M' }[m[2]];
      return v.replace(/\{(left|right)\}/g, (_, w) => (mirror ? (w === 'left' ? 'right' : 'left') : w));
    }
    return v;
  }
  const other = (side) => (side === 'left' ? 'right' : 'left');
  // forehand faces the middle: right-hander on the left, or left-hander on the right
  const forehandInMiddle = (hand, side) => (hand === 'right') === (side === 'left');

  function playedSideFor(s, st) {
    if (s.fixedSide) return s.fixedSide;
    if (s.handedSide) return st.hand === 'right' ? s.authoredSide : other(s.authoredSide);
    return st.side;
  }

  function handsText(st) {
    if (st.hand === st.partnerHand) return `You are both ${st.hand}-handed.`;
    return `You are ${st.hand}-handed and your partner is ${st.partnerHand}-handed.`;
  }

  function prepareScenario(s, st) {
    const played = playedSideFor(s, st);
    const out = mirrorDeep(s, played !== (s.authoredSide || 'right'));
    out.playedSide = played;

    // who has their forehand in the middle decides middle-ball answers
    const youFM = forehandInMiddle(st.hand, played);
    const partnerFM = forehandInMiddle(st.partnerHand, other(played));
    const key = youFM && !partnerFM ? 'you' : partnerFM && !youFM ? 'partner' : youFM ? 'both' : 'neither';
    const taker = key === 'you' ? 'you' : 'partner';
    out.steps.forEach((step) => {
      if (step.optionsBy) step.options = step.optionsBy[key];
      if (step.hitter === 'taker') step.hitter = taker;
    });

    const json = JSON.stringify(out)
      .split('{hands}').join(handsText(st))
      .split('{taker_volleys}').join(taker === 'you' ? 'You volley it.' : 'Your partner volleys it.');
    return JSON.parse(json);
  }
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
      el('circle', { r: 0.46, class: 'swing-ring' }, g);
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
      setLift(liftFor(b.h));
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

  // ------------------------------------------------------------------ animation
  // Shot paths are lists of points: [x, y] or [x, y, 'b'] (bounce) or [x, y, 'g'] (glass).
  // Points listed in `bounces`, or on a wall line, are treated as bounces / glass hits.
  let animToken = 0;

  function setLift(lift) {
    ballEls.inner.style.transform = `translate(0px, ${-lift}px) scale(${1 + lift * 0.33})`;
  }
  function setBall(x, y, lift) {
    ballEls.g.style.display = '';
    ballEls.g.style.transform = `translate(${x}px, ${y}px)`;
    setLift(lift);
  }
  const isBounce = (p, bounces) => p[2] === 'b' || (bounces || []).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05);
  const onWall = (p) => p[2] === 'g' || p[1] <= 0.02 || p[1] >= 19.98 || p[0] <= 0.02 || p[0] >= 9.98;

  function buildFlight(path, opts) {
    const lifts = path.map((p, i) => {
      if (isBounce(p, opts.bounces)) return 0;
      if (i === 0) return p[2] === 'g' ? 0.7 : 0.8;
      if (onWall(p)) return 0.7;
      if (i === path.length - 1 && opts.endLift != null) return opts.endLift;
      return 0.7;
    });
    const contactStart = !isBounce(path[0], opts.bounces) && path[0][2] !== 'g';
    const segs = [];
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i], b = path[i + 1];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const first = i === 0 && contactStart;
      const speed = first && opts.h === 'high' ? 7 : 11;
      segs.push({ a, b, la: lifts[i], lb: lifts[i + 1], arc: first ? ARC[opts.h || 'mid'] : 0.35, dur: Math.max(220, (d / speed) * 1000) });
    }
    return { segs, contactStart };
  }

  function animateFlight(segs, token) {
    return new Promise((resolve) => {
      if (!segs.length) return resolve(true);
      svg.classList.add('animating');
      let i = 0, t0 = null;
      const frame = (ts) => {
        if (token !== animToken) { svg.classList.remove('animating'); return resolve(false); }
        if (t0 === null) t0 = ts;
        const s = segs[i];
        const t = (ts - t0) / s.dur;
        if (t >= 1) {
          setBall(s.b[0], s.b[1], s.lb);
          i++; t0 = ts;
          if (i >= segs.length) { svg.classList.remove('animating'); return resolve(true); }
        } else {
          setBall(s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t, s.la + (s.lb - s.la) * t + s.arc * Math.sin(Math.PI * t));
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  function movePlayers(players, ms) {
    Object.keys(players || {}).forEach((k) => {
      scene.players[k] = clone(players[k]);
      playerEls[k].style.transitionDuration = ms + 'ms';
      setPos(playerEls[k], players[k]);
    });
  }
  function resetPlayerDurations() {
    Object.values(playerEls).forEach((g) => { g.style.transitionDuration = ''; });
  }

  function swingAt(p) {
    let best = null, bd = 1.6;
    Object.keys(scene.players).forEach((k) => {
      const q = scene.players[k];
      const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (d < bd) { bd = d; best = k; }
    });
    if (!best) return;
    const g = playerEls[best];
    g.classList.remove('swing');
    void g.getBBox();
    g.classList.add('swing');
    setTimeout(() => g.classList.remove('swing'), 500);
  }

  function playShot(shot, token, endLift) {
    const { segs, contactStart } = buildFlight(shot.path, { bounces: shot.bounces, h: shot.h, endLift });
    if (contactStart) swingAt(shot.path[0]);
    if (shot.players) movePlayers(shot.players, segs.reduce((a, s) => a + s.dur, 0));
    return animateFlight(segs, token);
  }

  // Plays the lead-up: optional rally shots, then the scene's incoming ball (its trail).
  async function playIntro(s) {
    const token = ++animToken;
    const r = s.rally || {};
    const b = s.scene.ball;
    scene = { players: Object.assign(clone(s.scene.players), clone(r.players || {})), ball: b && !b.trail ? clone(b) : null };
    clearOverlays();
    renderScene(true);
    await wait(450);
    if (token !== animToken) return false;

    const shots = clone(r.shots || []);
    if (b && b.trail) shots.push({ path: b.trail, bounces: b.bounces, h: b.h, players: s.scene.players, final: true });
    else movePlayers(s.scene.players, 700);

    for (const shot of shots) {
      const ok = await playShot(shot, token, shot.final ? liftFor(b.h) : undefined);
      if (!ok) return false;
    }
    if (!shots.length) await wait(700);
    if (token !== animToken) return false;
    scene = clone(s.scene);
    resetPlayerDurations();
    renderScene(false);
    return true;
  }

  function flashFreeze() {
    const f = $('#freeze');
    f.classList.remove('show');
    void f.offsetWidth;
    f.classList.add('show');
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
    document.body.classList.toggle('in-game', id === 'game');
    $('#topScore').textContent = '';
    window.scrollTo(0, 0);
  }

  function renderHome() {
    animToken++;
    state.intro = false;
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
    document.querySelectorAll('[data-setting]').forEach((b) => {
      const on = progress.settings[b.dataset.setting] === b.dataset.value;
      b.classList.toggle('active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function startLevel(levelId) {
    state.levelId = levelId;
    state.list = scenariosFor(levelId).map((s) => prepareScenario(s, progress.settings));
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
    if (REDUCED) {
      scene = clone(s.scene);
      clearOverlays();
      renderScene(true);
      return showStep();
    }
    runIntro();
  }

  function runIntro() {
    const s = curScenario();
    state.intro = true;
    tapMode = null;
    svg.classList.remove('interactive');
    $('#panel').innerHTML = `
      ${panelHead()}
      <h2>${esc(s.title)}</h2>
      <p class="setup">${esc(s.setup)}</p>
      ${renderDots()}
      <div class="step-card intro-card">
        <div class="step-label">Watch the point</div>
        <p class="prompt"><span class="live-dot" aria-hidden="true"></span>The point plays out, then pauses at the moment you have to decide…</p>
      </div>
      <div class="panel-actions">
        <button class="btn ghost" data-action="quit">Quit to levels</button>
        <button class="btn primary" data-action="skip">Skip</button>
      </div>`;
    updateTopScore();
    $('#panel').scrollTop = 0;
    $('#courtHint').textContent = 'Watch the point…';
    playIntro(s).then((done) => { if (done && state.intro && curScenario() === s) endIntro(false); });
  }

  function endIntro(skipped) {
    state.intro = false;
    if (skipped) {
      animToken++;
      scene = clone(curScenario().scene);
      resetPlayerDurations();
      clearOverlays();
      renderScene(true);
    }
    flashFreeze();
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
    const s = curScenario();
    const sideNote = s.playedSide !== progress.settings.side
      ? `<span class="side-tag fixed" title="${s.handedSide ? 'This shot is played from your forehand side' : 'This situation is always played from this side'}">${SIDE_NAME[s.playedSide]} only</span>`
      : `<span class="side-tag">${SIDE_NAME[s.playedSide]}</span>`;
    return `
      <div class="panel-head">
        <span class="pill">Level ${lvl.id} · ${esc(lvl.name)}</span>
        <span class="muted">${sideNote} Situation ${state.sIdx + 1} / ${state.list.length}</span>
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
    const nb = step.scene && step.scene.ball;
    if (nb && nb.trail && !REDUCED) {
      // animate the ball along its new path (e.g. coming off the glass), then draw the scene
      const token = ++animToken;
      layers.traj.innerHTML = '';
      playShot({ path: nb.trail, bounces: nb.bounces, h: nb.h, players: step.scene.players }, token, liftFor(nb.h))
        .then((ok) => { if (ok) { resetPlayerDurations(); renderScene(false); } });
    } else {
      renderScene(false);
    }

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
      <p class="setup ${state.stepIdx > 0 ? 'clamp' : ''}" title="${state.stepIdx > 0 ? 'Tap to show the full situation' : ''}">${esc(s.setup)}</p>
      ${renderDots()}
      <div class="step-card">
        <div class="step-label">${stepHeading(step, state.stepIdx, s.steps.length)}</div>
        ${step.context ? `<p class="context">${esc(step.context)}</p>` : ''}
        <p class="prompt">${esc(step.prompt)}</p>
        ${body}
      </div>
      <div id="feedback"></div>
      <div class="panel-actions">
        <div class="actions-left">
          <button class="btn ghost" data-action="quit">Quit to levels</button>
          ${state.stepIdx === 0 && !REDUCED ? '<button class="btn ghost" data-action="replay">Replay point</button>' : ''}
        </div>
        <button class="btn primary" id="continueBtn" hidden></button>
      </div>`;
    updateTopScore();

    // compact layout: the panel scrolls on its own; later steps jump to the question card
    const panel = $('#panel');
    panel.scrollTop = 0;
    if (state.stepIdx > 0 && panel.scrollHeight > panel.clientHeight) {
      panel.scrollTop = document.querySelector('.step-card').getBoundingClientRect().top - panel.getBoundingClientRect().top - 8;
    }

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

      // fly the ball from the hitter to the target (deep targets get a lob's arc)
      const deep = z && z.half === 'opp' && z.id.startsWith('back');
      const token = ++animToken;
      layers.traj.innerHTML = '';
      scene.ball = { pos: [x, y], h: 'low', shot: [from, [x, y]] };
      const done = () => renderScene(false);
      if (REDUCED) done();
      else playShot({ path: [from, [x, y, 'b']], h: deep ? 'high' : 'mid' }, token).then((ok) => { if (ok) done(); });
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
    $('#panel').scrollTop = 0;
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
    const setup = e.target.closest('.setup.clamp');
    if (setup) { setup.classList.remove('clamp'); return; }
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.level) return startLevel(Number(t.dataset.level));
    if (t.dataset.setting) { progress.settings[t.dataset.setting] = t.dataset.value; saveProgress(); return renderHome(); }
    if (t.dataset.opt != null) return answerChoice(Number(t.dataset.opt));
    const a = t.dataset.action;
    if (a === 'home' || a === 'quit') return renderHome();
    if (a === 'skip') return endIntro(true);
    if (a === 'replay') return runIntro();
    if (a === 'retry') { state.levelPoints -= state.lastGot || 0; state.lastGot = 0; return startScenario(); }
    if (a === 'next-scenario') { state.sIdx++; return startScenario(); }
    if (a === 'level-done') return finishLevel();
    if (a === 'reset') {
      if (confirm('Reset all your progress?')) { progress = { best: {}, settings: progress.settings }; saveProgress(); renderHome(); }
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
