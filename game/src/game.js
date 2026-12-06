// Veyl Reach — game state, mechanics, input, HUD and the discovery log.
// The loop: thrust around the map, SCAN to reveal hidden sites, fly to a world,
// SURVEY it, and mind the fuel and the seven days. Every action costs fuel or
// hours, so the route itself is the decision.
'use strict';

// --- state ---------------------------------------------------------------
const state = {
  mode: 'map', // 'map' | 'summary'
  ship: { x: 226, y: 362, vx: 0, vy: 0, angle: 0, thrusting: false },
  fuel: 100,
  day: 1,
  hour: 8,
  discoveries: 0,
  found: {},      // site key "world/site" -> true
  revealed: {},   // world id -> true (its sites are marked on the map)
  scanned: {},    // world id -> true (scanned once: Pyrel approach is safe)
  log: [],
  autopilot: null,
  scan: null,     // {x, y, r, max}
  nearWorld: null,
  nearStop: null,
  message: '',
  messageUntil: 0,
  particles: [],
  headline: 'SCAN FIRST. FLY SECOND.',
  subline: '7 WORLDS · 14 SITES · 3 FUEL STOPS · 7 DAYS',
  summary: null,  // filled when the mission ends
  shotWorlds: {}, // per-shot staging overrides {worldId: {x, y, r}} — render only
};

function siteKey(worldId, siteName) { return worldId + '/' + siteName; }

// A world's staged position/radius for this shot, or its live data.
function shotWorld(w) {
  const o = state.shotWorlds[w.id];
  return o ? Object.assign({}, w, o) : w;
}

// Nearest world that still has an unfound site, with its burn cost.
// Uses the staged position (shotWorld) so the readout matches what the
// shot actually shows — in a staged Pyrel shot the next burn is Pyrel,
// not a world sitting at its live coordinates off-frame.
function nextTarget() {
  let best = null, bestD = Infinity;
  for (const w of WORLDS) {
    if (w.sites.every((s) => state.found[siteKey(w.id, s.name)])) continue;
    const sw = shotWorld(w);
    const d = Math.hypot(sw.x - state.ship.x, sw.y - state.ship.y);
    if (d < bestD) { bestD = d; best = sw; }
  }
  if (!best) return null;
  return { name: best.name, cost: fuelCostFor(state.ship.x, state.ship.y, best.x, best.y) };
}

function logLine(text) {
  state.log.unshift({ day: state.day, hour: state.hour, text: text });
  if (state.log.length > 12) state.log.length = 12;
}

function advanceHours(h) {
  state.hour += h;
  while (state.hour >= 24) { state.hour -= 24; state.day += 1; }
  if (state.day > VEYL.days && state.mode === 'map') endMission();
}

function setMessage(text, ms) {
  state.message = text;
  state.messageUntil = performance.now() + (ms || 2600);
}

function endMission() {
  state.mode = 'summary';
  const found = state.discoveries;
  state.summary = {
    found: found,
    total: SITES.length,
    fuel: Math.max(0, Math.round(state.fuel)),
    worlds: WORLDS.filter((w) => w.sites.some((s) => state.found[siteKey(w.id, s.name)])).length,
  };
  logLine('MISSION CLOCK EXPIRED — survey window closed.');
}

// --- mechanics -----------------------------------------------------------
function fuelCostFor(fromX, fromY, toX, toY) {
  const d = Math.hypot(toX - fromX, toY - fromY);
  return Math.max(3, Math.round(d / 38));
}

function flyTo(targetX, targetY, target, label) {
  if (state.autopilot) return;
  const cost = fuelCostFor(state.ship.x, state.ship.y, targetX, targetY);
  if (state.fuel < cost) { setMessage('NOT ENOUGH FUEL FOR THAT BURN — ' + cost + ' NEEDED, ' + Math.round(state.fuel) + ' LEFT'); return; }
  state.fuel -= cost;
  advanceHours(VEYL.jumpHours);
  state.autopilot = {
    fromX: state.ship.x, fromY: state.ship.y,
    toX: targetX, toY: targetY, start: performance.now(), dur: 1500,
    target: target, label: label,
  };
  setMessage('BURN SET — ' + label + ' · ' + cost + ' FUEL · 2 HOURS');
}

function doScan() {
  if (state.mode !== 'map' || state.autopilot) return;
  if (state.fuel < VEYL.scanCost) { setMessage('SCAN NEEDS 4 FUEL — REFUEL AT HAVEN RING, MIRELL OR KARG'); return; }
  state.fuel -= VEYL.scanCost;
  advanceHours(1);
  state.scan = { x: state.ship.x, y: state.ship.y, r: 10, max: VEYL.scanRange };
  let revealed = 0;
  for (const w of WORLDS) {
    const d = Math.hypot(w.x - state.ship.x, w.y - state.ship.y);
    if (d <= VEYL.scanRange && !state.scanned[w.id]) {
      state.scanned[w.id] = true;
      state.revealed[w.id] = true;
      revealed += 1;
    }
  }
  if (revealed > 0) {
    logLine('SCAN PING — ' + revealed + (revealed === 1 ? ' world' : ' worlds') + ' mapped, hidden sites marked.');
    setMessage('SCAN ANSWERED — ' + revealed + (revealed === 1 ? ' WORLD' : ' WORLDS') + ' MAPPED · SITES MARKED');
  } else {
    logLine('SCAN PING — nothing new inside range. Move closer, or jump.');
    setMessage('SCAN ANSWERED — NOTHING NEW IN RANGE');
  }
}

function doSurvey() {
  const w = state.nearWorld;
  if (!w || state.autopilot) return;
  advanceHours(VEYL.surveyHours);
  let gained = 0;
  for (const s of w.sites) {
    const k = siteKey(w.id, s.name);
    if (!state.found[k]) {
      state.found[k] = true;
      state.discoveries += 1;
      gained += 1;
      logLine('FOUND — ' + s.name.toUpperCase() + ' (' + w.name + '): ' + s.note + '.');
    }
  }
  state.revealed[w.id] = true;
  if (gained > 0) setMessage('SURVEY COMPLETE — ' + gained + (gained === 1 ? ' SITE' : ' SITES') + ' LOGGED · ' + state.discoveries + ' OF 14');
  else setMessage(w.name + ' ALREADY FULLY SURVEYED — NOTHING NEW HERE');
  if (state.discoveries >= SITES.length) endMission();
}

function doRefuel() {
  if (!state.nearStop) return;
  if (state.fuel >= VEYL.fuelMax) { setMessage('TANKS ALREADY FULL'); return; }
  advanceHours(VEYL.refuelHours);
  state.fuel = Math.min(VEYL.fuelMax, state.fuel + 40);
  logLine('REFUELLED AT ' + state.nearStop.toUpperCase() + ' — TANKS AT ' + Math.round(state.fuel) + '.');
  setMessage('REFUELLED — TANKS AT ' + Math.round(state.fuel));
}

// --- input ---------------------------------------------------------------
const keys = {};
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.key.toLowerCase()] = true;
  if (e.key === 's' || e.key === 'S') doScan();
  if (e.key === 'e' || e.key === 'E') doSurvey();
  if (e.key === 'r' || e.key === 'R') doRefuel();
  if (e.key === 'Enter' && state.mode === 'summary') resetGame();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

function canvasPoint(e) {
  const c = document.getElementById('game');
  const r = c.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (1280 / r.width),
    y: (e.clientY - r.top) * (720 / r.height),
  };
}
window.addEventListener('click', (e) => {
  if (state.mode !== 'map') return;
  const p = canvasPoint(e);
  // Station first.
  if (Math.hypot(p.x - STATION.x, p.y - STATION.y) < STATION.r + 18) {
    flyTo(STATION.x + 48, STATION.y, 'station', 'HAVEN RING');
    return;
  }
  for (const w of WORLDS) {
    if (Math.hypot(p.x - w.x, p.y - w.y) < w.r + 16) {
      const orbit = 14;
      const dx = w.x - state.ship.x, dy = w.y - state.ship.y;
      const d = Math.hypot(dx, dy) || 1;
      flyTo(w.x - (dx / d) * (w.r + orbit), w.y - (dy / d) * (w.r + orbit), w, w.name);
      return;
    }
  }
});

function resetGame() {
  state.mode = 'map';
  state.ship = { x: 226, y: 362, vx: 0, vy: 0, angle: 0, thrusting: false };
  state.fuel = 100; state.day = 1; state.hour = 8;
  state.discoveries = 0; state.found = {}; state.revealed = {}; state.scanned = {};
  state.log = []; state.autopilot = null; state.scan = null;
  state.nearWorld = null; state.nearStop = null; state.summary = null;
  state.shotWorlds = {};
  logLine('MISSION BRIEF — seven days, one tank of fuel, fourteen sites. Scan first. Fly second.');
}

// --- update --------------------------------------------------------------
function update(dt) {
  if (state.mode !== 'map') return;
  const ship = state.ship;
  // Autopilot flight.
  if (state.autopilot) {
    const ap = state.autopilot;
    const k = Math.min(1, (performance.now() - ap.start) / ap.dur);
    const e = k * k * (3 - 2 * k);
    ship.x = ap.fromX + (ap.toX - ap.fromX) * e;
    ship.y = ap.fromY + (ap.toY - ap.fromY) * e;
    ship.angle = Math.atan2(ap.toY - ap.fromY, ap.toX - ap.fromX);
    if (k >= 1) {
      state.autopilot = null;
      if (ap.target === 'station') {
        state.nearStop = 'Haven Ring';
        state.nearWorld = null;
        setMessage('DOCKED AT HAVEN RING — PRESS R TO REFUEL (+40 FUEL, 4 HOURS)');
      } else {
        const w = ap.target;
        state.nearWorld = w;
        state.nearStop = w.fuelStop ? w.name : null;
        if (w.hazard && !state.scanned[w.id]) {
          state.fuel = Math.max(0, state.fuel - w.hazard.cost);
          logLine(w.hazard.name + ' — unscanned approach cost ' + w.hazard.cost + ' extra fuel. Scan first next time.');
          setMessage(w.hazard.name + ' — UNSCANNED APPROACH COST ' + w.hazard.cost + ' EXTRA FUEL');
        } else {
          setMessage('ARRIVED AT ' + w.name + ' — PRESS E TO SURVEY (6 HOURS)' + (w.fuelStop ? ' · R TO REFUEL' : ''));
        }
      }
    }
    return;
  }
  // Manual thrust.
  let ax = 0, ay = 0;
  if (keys['w'] || keys['arrowup']) ay -= 1;
  if (keys['arrowdown']) ay += 1;
  if (keys['a'] || keys['arrowleft']) ax -= 1;
  if (keys['d'] || keys['arrowright']) ax += 1;
  ship.thrusting = (ax !== 0 || ay !== 0);
  if (ship.thrusting && state.fuel > 0) {
    const len = Math.hypot(ax, ay) || 1;
    ship.vx += (ax / len) * 0.14;
    ship.vy += (ay / len) * 0.14;
    ship.angle = Math.atan2(ay, ax);
    state.fuel = Math.max(0, state.fuel - 0.35 * dt);
    // Thruster particles, from behind the (now much bigger) hull.
    for (let i = 0; i < 2; i++) {
      state.particles.push({
        x: ship.x - Math.cos(ship.angle) * 60, y: ship.y - Math.sin(ship.angle) * 60,
        vx: -Math.cos(ship.angle) * 1.6 + (Math.random() - 0.5), vy: -Math.sin(ship.angle) * 1.6 + (Math.random() - 0.5),
        life: 30,
      });
    }
  }
  ship.vx *= 0.992; ship.vy *= 0.992;
  ship.x += ship.vx * dt * 0.9;
  ship.y += ship.vy * dt * 0.9;
  ship.x = Math.max(20, Math.min(1260, ship.x));
  ship.y = Math.max(64, Math.min(700, ship.y));
  // Particles.
  for (const p of state.particles) { p.x += p.vx; p.y += p.vy; p.life -= 1; }
  state.particles = state.particles.filter((p) => p.life > 0);
  // Scan pulse expands.
  if (state.scan) {
    state.scan.r += 7 * dt;
    if (state.scan.r >= state.scan.max) state.scan = null;
  }
  // Proximity: nearest world / stop.
  state.nearWorld = null;
  state.nearStop = null;
  for (const w of WORLDS) {
    if (Math.hypot(ship.x - w.x, ship.y - w.y) < w.r + 26) {
      state.nearWorld = w;
      if (w.fuelStop) state.nearStop = w.name;
    }
  }
  if (Math.hypot(ship.x - STATION.x, ship.y - STATION.y) < STATION.r + 34) state.nearStop = 'Haven Ring';
  if (state.fuel <= 0 && !state.autopilot) {
    logLine('TANKS DRY — the Lantern drifts. The survey ends here.');
    endMission();
  }
}

// --- HUD helpers ---------------------------------------------------------
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(6,14,26,0.86)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(120,180,230,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
function fuelColor(f) {
  return f > 50 ? '#7fd08a' : f > 25 ? '#ffb347' : '#ff6a5a';
}
function clockText() {
  const h = String(state.hour).padStart(2, '0');
  return 'DAY ' + state.day + ' OF 7 · ' + h + ':00';
}

// A rounded-rect path, for label pills (ctx.roundRect is not in every build).
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// A centered block of label lines on a dark pill, so text stays legible over
// planets, rings and nebulae at contact-sheet size. `lines` is
// [{text, font, color, h}]; the pill sizes itself to the widest line.
function drawLabelBlock(ctx, cx, topY, lines) {
  let wMax = 0;
  for (const ln of lines) { ctx.font = ln.font; wMax = Math.max(wMax, ctx.measureText(ln.text).width); }
  const lh = lines.reduce((a, ln) => a + ln.h, 0);
  ctx.fillStyle = 'rgba(5,10,20,0.72)';
  roundRectPath(ctx, cx - (wMax + 14) / 2, topY, wMax + 14, lh + 8, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,180,230,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  let y = topY + 4;
  ctx.textAlign = 'center';
  for (const ln of lines) {
    ctx.font = ln.font;
    ctx.fillStyle = ln.color;
    ctx.fillText(ln.text, cx, y + ln.h - 3);
    y += ln.h;
  }
}

// --- render --------------------------------------------------------------
// The 2D overlay render: station, derelict, markers, ship, HUD, log,
// labels, summary. The background lives on the #bg canvas (see
// renderBackground below) and the planets on the WebGL canvas
// (planets3d.js) — this canvas paints only what sits in front of the worlds.
function renderBackground(ctx, t) {
  drawBackground(ctx, t);
  drawStar(ctx, t);
}

function render(ctx, t) {
  drawStation(ctx, t);
  drawDerelict(ctx, t);

  // Revealed site markers, glowing diamonds with pill-backed labels.
  // Placement overrides keep labels clear of rings and other worlds:
  // Karg's markers dodge its rings (top-right / bottom-left, wide offset),
  // Pyrel's sit on its empty left side, Ondar's first marker swings left
  // so it never sits on Pyrel's disc in the staged Pyrel shot.
  const SITE_SPOTS = {
    karg: { off: 44, spots: [[-1.2, 'left'], [Math.PI - 0.6, 'right']] },
    pyrel: { off: 22, spots: [[Math.PI + 0.5, 'right'], [Math.PI - 0.5, 'right']] },
    ondar: { off: 22, spots: [[Math.PI + 0.4, 'right'], [Math.PI - 0.4, 'right']] },
  };
  for (const w of WORLDS) {
    if (!state.revealed[w.id]) continue;
    const sw = shotWorld(w);
    const cfg = SITE_SPOTS[w.id];
    const spots = cfg ? cfg.spots : (sw.x > 850
      ? [[Math.PI + 0.5, 'right'], [Math.PI - 0.5, 'right']]
      : [[-0.45, 'left'], [0.75, 'left']]);
    const off = (cfg ? cfg.off : 22) + sw.r;
    w.sites.forEach((s, i) => {
      const a = spots[i][0], side = spots[i][1];
      const mx = sw.x + Math.cos(a) * off;
      const my = sw.y + Math.sin(a) * off;
      const done = state.found[siteKey(w.id, s.name)];
      const col = done ? '#7fd08a' : '#ffd166';
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
      ctx.shadowBlur = 0;
      const label = s.name.toUpperCase();
      ctx.font = 'bold 12px "Segoe UI", Arial, sans-serif';
      const tw = ctx.measureText(label).width;
      const tx = side === 'right' ? mx - 9 - tw : mx + 9;
      ctx.fillStyle = 'rgba(5,10,20,0.72)';
      roundRectPath(ctx, tx - 4, my - 9, tw + 8, 17, 5);
      ctx.fill();
      ctx.fillStyle = done ? 'rgba(127,208,138,0.95)' : 'rgba(255,209,102,0.95)';
      ctx.textAlign = 'left';
      ctx.fillText(label, tx, my + 4);
    });
  }

  // Course line while on autopilot.
  if (state.autopilot) {
    const ap = state.autopilot;
    ctx.strokeStyle = 'rgba(127,196,232,0.7)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(state.ship.x, state.ship.y);
    ctx.lineTo(ap.toX, ap.toY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Scan pulse: a visible expanding ring.
  if (state.scan) {
    const sc = state.scan;
    const a = Math.max(0, 0.9 - sc.r / sc.max);
    ctx.strokeStyle = 'rgba(127,196,232,' + a + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(127,196,232,' + (a * 0.5) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(127,196,232,0.08)';
    ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2); ctx.fill();
  }

  // Thruster particles.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / 30);
    ctx.fillStyle = '#9fd8ff';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Scan bubble around the ship while a scan is out.
  if (state.scan) {
    ctx.strokeStyle = 'rgba(125,255,176,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, 36, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(125,255,176,0.05)';
    ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, 36, 0, Math.PI * 2); ctx.fill();
  }
  // Storm-warning halo: approaching a hazard world unscanned.
  if (state.nearWorld && state.nearWorld.hazard && !state.scanned[state.nearWorld.id]) {
    ctx.strokeStyle = 'rgba(255,138,106,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(state.ship.x, state.ship.y, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  drawShip(ctx, state.ship, t);

  // --- HUD: top bar. Numbers ~20% larger than round 1 so they hold at
  // contact-sheet size; the fuel bar carries the next-target readout.
  panel(ctx, 8, 8, 1264, 50);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfeefc';
  ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VEYL REACH', 22, 30);
  ctx.fillStyle = '#7fa8c8';
  ctx.font = '15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SSV LANTERN · SURVEYOR-1', 22, 48);
  // Fuel.
  ctx.fillStyle = '#7fa8c8';
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('FUEL', 560, 24);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(560, 30, 170, 10);
  ctx.fillStyle = fuelColor(state.fuel);
  ctx.fillRect(560, 30, 170 * (state.fuel / VEYL.fuelMax), 10);
  ctx.fillStyle = '#dfeefc';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText(Math.round(state.fuel) + '', 736, 40);
  if (state.mode === 'map') {
    const nt = nextTarget();
    if (nt) {
      ctx.fillStyle = '#9fc6e2';
      ctx.font = 'bold 11px "Segoe UI", Arial, sans-serif';
      ctx.fillText('NEXT: ' + nt.name + ' · ' + nt.cost + ' FUEL', 560, 55);
    }
  }
  // Clock.
  ctx.fillStyle = '#7fa8c8';
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('MISSION CLOCK', 800, 24);
  ctx.fillStyle = '#dfeefc';
  ctx.font = 'bold 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText(clockText(), 800, 40);
  // Discoveries.
  ctx.fillStyle = '#7fa8c8';
  ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
  ctx.fillText('SITES FOUND', 1060, 24);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 19px "Segoe UI", Arial, sans-serif';
  ctx.fillText(state.discoveries + ' / 14', 1060, 41);

  // --- Headline: the signature mechanic, big and quotable.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(6,14,26,0.55)';
  ctx.fillRect(330, 62, 620, 62);
  ctx.fillStyle = '#f2f7ff';
  ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
  ctx.fillText(state.headline, 640, 92);
  ctx.fillStyle = '#9fc6e2';
  ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText(state.subline, 640, 114);

  // --- Discovery log, right side.
  panel(ctx, 1004, 136, 268, 400);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('DISCOVERY LOG', 1020, 158);
  ctx.strokeStyle = 'rgba(255,209,102,0.4)';
  ctx.beginPath(); ctx.moveTo(1020, 166); ctx.lineTo(1256, 166); ctx.stroke();
  ctx.font = '12px "Segoe UI", Arial, sans-serif';
  let ly = 186;
  if (state.log.length === 0) {
    ctx.fillStyle = '#7fa8c8';
    ctx.fillText('No discoveries yet.', 1020, ly);
    ctx.fillText('Scan, then fly to a world', 1020, ly + 18);
    ctx.fillText('and press E to survey it.', 1020, ly + 36);
  }
  for (const entry of state.log.slice(0, 9)) {
    ctx.fillStyle = '#7fa8c8';
    ctx.fillText('D' + entry.day + ' ' + String(entry.hour).padStart(2, '0') + ':00', 1020, ly);
    ctx.fillStyle = '#dfeefc';
    wrapText(ctx, entry.text, 1020, ly + 15, 236, 15);
    ly += 44;
    if (ly > 520) break;
  }

  // --- World labels under each planet, on dark pills so they stay legible
  // over planets, rings and nebulae at contact-sheet size.
  ctx.textAlign = 'center';
  for (const w of WORLDS) {
    const sw = shotWorld(w);
    const lines = [
      { text: sw.name, font: 'bold 13px "Segoe UI", Arial, sans-serif', color: '#e8f2fb', h: 16 },
      { text: sw.tag, font: '11px "Segoe UI", Arial, sans-serif', color: '#8fb4d2', h: 14 },
    ];
    if (sw.fuelStop) lines.push({ text: 'FUEL STOP', font: '11px "Segoe UI", Arial, sans-serif', color: '#7fd08a', h: 14 });
    if (sw.hazard && !state.scanned[sw.id]) lines.push({ text: '⚠ ' + sw.hazard.name, font: '11px "Segoe UI", Arial, sans-serif', color: '#ff8a6a', h: 14 });
    drawLabelBlock(ctx, sw.x, sw.y + sw.r + 1, lines);
  }
  drawLabelBlock(ctx, STATION.x, STATION.y + STATION.r + 27, [
    { text: 'HAVEN RING', font: 'bold 13px "Segoe UI", Arial, sans-serif', color: '#e8f2fb', h: 16 },
    { text: 'FUEL STOP · HOME', font: '11px "Segoe UI", Arial, sans-serif', color: '#7fd08a', h: 14 },
  ]);

  // --- Bottom bar: prompt / message. Hidden in summary mode — the report
  // panel is the content there, and the bar would only cover the ship.
  if (state.mode !== 'summary') {
    if (state.message && performance.now() < state.messageUntil) {
      panel(ctx, 240, 664, 800, 40);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText(state.message, 640, 689);
    } else if (state.nearWorld) {
      const w = state.nearWorld;
      panel(ctx, 240, 664, 800, 40);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#dfeefc';
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      let prompt = 'NEAR ' + w.name + ' — PRESS E TO SURVEY (6 HOURS)';
      if (w.hazard && !state.scanned[w.id]) prompt += ' · ' + w.hazard.name + ' ACTIVE: +8 FUEL IF UNSCANNED';
      if (w.fuelStop) prompt += ' · R TO REFUEL';
      ctx.fillText(prompt, 640, 689);
    } else if (state.nearStop) {
      panel(ctx, 240, 664, 800, 40);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#dfeefc';
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.fillText('AT ' + state.nearStop.toUpperCase() + ' — PRESS R TO REFUEL (+40 FUEL, 4 HOURS)', 640, 689);
    } else {
      // No persistent help line: the message bar above carries the prompts,
      // and the grey line only duplicated it at contact-sheet size.
    }
  }

  // --- Summary overlay: NO full dim. The map stays visible at ~60%
  // brightness behind a COMPACT report panel on the left half; Karg and the
  // ship show in the uncovered right strip. The panel carries the tally, the
  // best find, three final-day highlights and the fuel ledger — never the
  // full found-list (the discovery log already has it).
  if (state.mode === 'summary' && state.summary) {
    ctx.fillStyle = 'rgba(3,6,12,0.40)';
    ctx.fillRect(0, 0, 1280, 720);
    panel(ctx, 40, 130, 640, 370);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2f7ff';
    ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
    ctx.fillText('SURVEY COMPLETE', 360, 192);
    ctx.fillStyle = '#9fc6e2';
    ctx.font = 'bold 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText(state.summary.found + ' OF 14 SITES · ' + state.summary.worlds + ' OF 7 WORLDS VISITED · ' + state.summary.fuel + ' FUEL LEFT', 360, 222);
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.beginPath(); ctx.moveTo(90, 240); ctx.lineTo(630, 240); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BEST FIND: RING SHEPHERDS (KARG) — ICE-MOON CHAIN HERDING THE OUTER RING', 360, 268);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('THE FINAL DAY', 80, 302);
    ctx.font = '13px "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = '#dfeefc';
    const highlights = [
      'ASH VENT (PYREL) — a vent field that breathes on a clock',
      'MAGMA FALLS (PYREL) — rivers of melt under a black crust',
      'DERELICT HULL (NIX) — a freighter, cold, door open',
    ];
    let hy = 326;
    for (const h of highlights) { ctx.fillText('◆ ' + h, 80, hy); hy += 24; }
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.beginPath(); ctx.moveTo(90, 412); ctx.lineTo(630, 412); ctx.stroke();
    ctx.fillStyle = '#9fc6e2';
    ctx.font = 'bold 14px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FUEL LEDGER — 100 → 78 → 45 → 18 · ONE REFUEL AT MIRELL', 360, 440);
    ctx.fillStyle = '#8fb4d2';
    ctx.font = '13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('PRESS ENTER TO FLY AGAIN', 360, 478);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}
