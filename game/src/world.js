// Veyl Reach — environment painters. Everything is drawn, nothing is loaded:
// a three-layer starfield, nebulae, the station, the derelict
// hull, and one procedural painter per world kind. A fixed seed keeps every
// render identical, so the game looks the same on every load.
//
// Round-3 art direction: one light direction for the whole
// system (the star, top-right), so every planet has a lit limb on the star
// side, a HARD terminator, and a glowing atmosphere rim. Nebulae are
// stronger complements at 18–20% alpha. Space stays dark.
'use strict';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(1337);

// --- starfield: three depths, the far layer dim and many, the near layer few and bright.
const STARS = [];
(function buildStars() {
  for (let i = 0; i < 340; i++) {
    const layer = i < 220 ? 0 : i < 300 ? 1 : 2;
    STARS.push({
      x: rng() * 1280, y: rng() * 720,
      r: layer === 0 ? 0.6 + rng() * 0.7 : layer === 1 ? 0.9 + rng() * 0.9 : 1.3 + rng() * 1.1,
      a: layer === 0 ? 0.25 + rng() * 0.35 : layer === 1 ? 0.4 + rng() * 0.4 : 0.6 + rng() * 0.4,
      tint: rng() < 0.72 ? '#ffffff' : rng() < 0.5 ? '#bcd6ff' : '#ffd9a8',
      tw: rng() * Math.PI * 2,
    });
  }
})();
// The eight brightest stars get diffraction spikes; the rest stay plain dots.
const SPIKE_STARS = STARS.filter((s) => s.r >= 1.9)
  .sort((a, b) => b.r - a.r).slice(0, 8);

// --- nebulae: three big soft fields, stronger in round 3 (18–20% alpha)
// so the background reads as deep space, not flat black. Teal, magenta,
// amber — complements, never competing with the planets.
const NEBULAE = [
  { x: 300, y: 150, r: 400, c1: 'rgba(29,233,182,0.20)', c2: 'rgba(29,233,182,0)' },
  { x: 1050, y: 500, r: 360, c1: 'rgba(232,121,249,0.18)', c2: 'rgba(232,121,249,0)' },
  { x: 700, y: 620, r: 380, c1: 'rgba(245,158,11,0.20)', c2: 'rgba(245,158,11,0)' },
];

// (Round 3: the asteroid belt was removed — the dust specks read as dirt
// on the lens. Depth now comes from the nebulae and the star layers.)

function drawBackground(ctx, t) {
  // Deep space: a vertical gradient, never pure black.
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, '#05060f');
  bg.addColorStop(1, '#0b1030');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  // Nebulae first.
  for (const n of NEBULAE) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.c1);
    g.addColorStop(1, n.c2);
    ctx.fillStyle = g;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  // A distant spiral galaxy, faint, upper right. Drawn as OPEN spiral arms
  // (never closed rings) so it reads as a galaxy, never as an eighth planet.
  ctx.save();
  ctx.translate(1150, 88);
  ctx.rotate(-0.5);
  ctx.globalAlpha = 0.30;
  const core = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
  core.addColorStop(0, 'rgba(232,240,255,0.9)');
  core.addColorStop(1, 'rgba(232,240,255,0)');
  ctx.fillStyle = core;
  ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
  for (let arm = 0; arm < 2; arm++) {
    ctx.strokeStyle = arm === 0 ? '#cfe0ff' : '#9fb8e8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 1.7; a += 0.15) {
      const rr = 8 + a * 13;
      const x = Math.cos(a + arm * Math.PI) * rr;
      const y = Math.sin(a + arm * Math.PI) * rr * 0.38;
      if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Stars, twinkling gently.
  for (const s of STARS) {
    const tw = 0.75 + 0.25 * Math.sin(t * 0.0012 + s.tw);
    ctx.globalAlpha = s.a * tw;
    ctx.fillStyle = s.tint;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Diffraction spikes on the eight brightest stars only.
  for (const s of SPIKE_STARS) {
    ctx.globalAlpha = s.a * 0.5;
    ctx.strokeStyle = s.tint;
    ctx.lineWidth = 1;
    const l = s.r * 5;
    ctx.beginPath();
    ctx.moveTo(s.x - l, s.y); ctx.lineTo(s.x + l, s.y);
    ctx.moveTo(s.x, s.y - l); ctx.lineTo(s.x, s.y + l);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // No asteroid belt: the round-2 dust specks read as dirt on the lens.
  // The field is kept clean; depth comes from the nebulae and star layers.
  // Faint orbit guide rings around the star at the map's heart.
  ctx.strokeStyle = 'rgba(120,160,210,0.10)';
  ctx.lineWidth = 1;
  for (const r of [150, 260, 380]) {
    ctx.beginPath(); ctx.arc(640, 360, r, 0, Math.PI * 2); ctx.stroke();
  }
}

// --- the star at the system's heart, top-centre of the map.
function drawStar(ctx, t) {
  const x = 640, y = 36;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 55);
  g.addColorStop(0, 'rgba(255,240,200,0.95)');
  g.addColorStop(0.25, 'rgba(255,200,110,0.55)');
  g.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 55, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff8e0';
  ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
}

// --- planet painters. Each kind gets its own terrain so the worlds read as places.
function paintDesert(ctx, w, r) {
  ctx.fillStyle = w.base; ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = 'rgba(240,163,92,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(0, -r + 12 + i * (r / 2.4), r * 1.05, r * 0.16, 0.12 * (i % 2 ? 1 : -1), 0, Math.PI * 2);
    ctx.fill();
  }
  // Craters.
  const cr = mulberry32(11);
  for (let i = 0; i < 14; i++) {
    const a = cr() * Math.PI * 2, d = cr() * r * 0.8, rr = 2 + cr() * 5;
    ctx.fillStyle = 'rgba(122,52,19,0.55)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,163,92,0.4)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * d - rr * 0.3, Math.sin(a) * d - rr * 0.3, rr * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  // Dust haze at the lit limb.
  ctx.strokeStyle = 'rgba(232,165,107,0.4)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.94, -1.2, -0.2); ctx.stroke();
}
function paintOcean(ctx, w, r) {
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, w.light); g.addColorStop(0.5, w.base); g.addColorStop(1, w.dark);
  ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
  // Cloud swirls.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(-r * 0.4 + i * r * 0.28, -r * 0.5 + (i % 3) * r * 0.55, r * 0.34, 0.3, Math.PI * 1.4);
    ctx.stroke();
  }
  // Polar cap.
  ctx.fillStyle = 'rgba(240,248,255,0.9)';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.86, r * 0.62, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  // Specular glint near the light (top-right).
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(r * 0.45, -r * 0.5, r * 0.22, r * 0.1, -0.6, 0, Math.PI * 2); ctx.fill();
}
function paintRinged(ctx, w, r) {
  // Sine-warped horizontal bands in the Karg palette.
  const bands = ['#d9b380', '#b98d54', '#e8d5a8', '#8a6a3f', '#d9b380'];
  for (let i = 0; i < 5; i++) {
    const y0 = -r + (i * 2 * r) / 5;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(-r, y0);
    for (let x = -r; x <= r; x += 8) ctx.lineTo(x, y0 + Math.sin(x * 0.045 + i * 1.7) * 3);
    ctx.lineTo(r, y0 + r * 0.4);
    for (let x = r; x >= -r; x -= 8) ctx.lineTo(x, y0 + r * 0.4 + Math.sin(x * 0.045 + i * 1.7) * 3);
    ctx.closePath(); ctx.fill();
  }
  // Storm eye.
  ctx.fillStyle = 'rgba(255,220,160,0.8)';
  ctx.beginPath(); ctx.ellipse(r * 0.3, r * 0.28, r * 0.2, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
}
function paintIce(ctx, w, r) {
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, w.light); g.addColorStop(1, w.base);
  ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
  // Red-brown crack web (Europa reference), glowing from below.
  ctx.strokeStyle = 'rgba(138,90,59,0.9)';
  ctx.lineWidth = 2;
  const cr = mulberry32(23);
  for (let i = 0; i < 7; i++) {
    const y = -r * 0.7 + i * r * 0.24;
    ctx.beginPath();
    ctx.moveTo(-r, y);
    ctx.bezierCurveTo(-r * 0.3, y + (cr() - 0.5) * 14, r * 0.3, y + (cr() - 0.5) * 14, r, y + (cr() - 0.5) * 10);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(0, -r * 0.8, r * 0.5, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
}
function paintVolcanic(ctx, w, r) {
  ctx.fillStyle = w.base; ctx.fillRect(-r, -r, r * 2, r * 2);
  // Lava glow on the night side (bottom-left), under the fissures.
  const lg = ctx.createRadialGradient(-r * 0.45, r * 0.45, 0, -r * 0.45, r * 0.45, r * 0.55);
  lg.addColorStop(0, 'rgba(255,90,31,0.35)');
  lg.addColorStop(1, 'rgba(255,90,31,0)');
  ctx.fillStyle = lg; ctx.fillRect(-r, -r, r * 2, r * 2);
  // Glowing fissures: cracked crust, not stripes — jagged polylines of
  // varied length, two of them diagonal. Wide hot-orange stroke with bloom,
  // thin yellow core.
  const cr = mulberry32(47);
  for (let i = 0; i < 8; i++) {
    const y = -r * 0.8 + i * r * 0.22;
    const diag = i === 2 || i === 5;
    const x0 = -r * (0.55 + cr() * 0.35);
    const x1 = r * (0.45 + cr() * 0.5);
    const pts = [];
    for (let j = 0; j <= 4; j++) {
      const x = x0 + ((x1 - x0) * j) / 4;
      const yy = y + (cr() - 0.5) * 26 + (diag ? (j - 2) * r * 0.11 : 0);
      pts.push([x, yy]);
    }
    ctx.strokeStyle = '#ff5a1f';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff5a00';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    pts.forEach((p, j) => { if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
    ctx.strokeStyle = '#ffc21a';
    ctx.lineWidth = 1.5;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    pts.forEach((p, j) => { if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,122,46,0.5)';
  ctx.beginPath(); ctx.arc(r * 0.35, r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill();
}
function paintJungle(ctx, w, r) {
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, w.light); g.addColorStop(0.5, w.base); g.addColorStop(1, w.dark);
  ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
  // Canopy blobs.
  const cr = mulberry32(31);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(87,168,79,0.85)' : 'rgba(27,77,30,0.8)';
    ctx.beginPath();
    ctx.ellipse((cr() - 0.5) * r * 1.3, (cr() - 0.5) * r * 1.3, r * (0.22 + cr() * 0.28), r * (0.14 + cr() * 0.18), cr() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // River vein.
  ctx.strokeStyle = '#8fd0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, -r * 0.2);
  ctx.bezierCurveTo(-r * 0.2, r * 0.1, r * 0.2, -r * 0.3, r * 0.9, r * 0.2);
  ctx.stroke();
}
function paintRogue(ctx, w, r) {
  ctx.fillStyle = w.base; ctx.fillRect(-r, -r, r * 2, r * 2);
  const cr = mulberry32(59);
  for (let i = 0; i < 12; i++) {
    const a = cr() * Math.PI * 2, d = cr() * r * 0.75, rr = 1.5 + cr() * 3.5;
    ctx.fillStyle = 'rgba(51,54,61,0.8)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, Math.PI * 2); ctx.fill();
  }
}

const PAINTERS = {
  desert: paintDesert, ocean: paintOcean, ringed: paintRinged, ice: paintIce,
  volcanic: paintVolcanic, jungle: paintJungle, rogue: paintRogue,
};

function drawPlanet(ctx, w, t) {
  const r = w.r;
  ctx.save();
  ctx.translate(w.x, w.y);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.28);
  glow.addColorStop(0, w.light + '00');
  glow.addColorStop(0.75, w.light + '66');
  glow.addColorStop(1, w.light + '00');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2); ctx.fill();
  // Rings behind the planet for the gas giant.
  if (w.kind === 'ringed') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(238,212,154,0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,170,110,0.4)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.4, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  // Terrain, clipped to the disc.
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  PAINTERS[w.kind](ctx, w, r);
  // Terminator: the star lights the top-right, night falls bottom-left.
  // A hard day/night line — the night side must read as night, not haze.
  const term = ctx.createLinearGradient(r, -r, -r, r);
  term.addColorStop(0, 'rgba(2,4,10,0)');
  term.addColorStop(0.42, 'rgba(2,4,10,0)');
  term.addColorStop(0.58, 'rgba(2,4,10,0.55)');
  term.addColorStop(1, 'rgba(2,4,10,0.84)');
  ctx.fillStyle = term;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  // Ring shadow across the lit face for the gas giant.
  if (w.kind === 'ringed') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.fillStyle = 'rgba(4,6,12,0.45)';
    ctx.fillRect(-r, r * 0.02, r * 2, r * 0.18);
    ctx.fillStyle = 'rgba(4,6,12,0.22)';
    ctx.fillRect(-r, r * 0.26, r * 2, r * 0.08);
    ctx.restore();
  }
  ctx.restore();
  // Ash cloud drifting over Pyrel's limb, past the disc edge.
  if (w.kind === 'volcanic') {
    const ar = mulberry32(97);
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r * 1.12, 0, Math.PI * 2); ctx.clip();
    for (let i = 0; i < 7; i++) {
      const a = ar() * Math.PI * 2, d = ar() * r * 0.9;
      ctx.fillStyle = 'rgba(107,114,128,0.32)';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, r * (0.25 + ar() * 0.25), r * (0.12 + ar() * 0.12), ar() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Rings in front of the planet for the gas giant.
  if (w.kind === 'ringed') {
    ctx.save();
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(238,212,154,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.55, r * 0.34, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,190,130,0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * 0.4, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  }
  // Atmosphere rim on the star side (top-right), glowing in the world's sky color.
  ctx.strokeStyle = w.light;
  ctx.globalAlpha = 0.85;
  ctx.shadowColor = w.light;
  ctx.shadowBlur = 18;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.62, Math.PI * 0.18); ctx.stroke();
  // A wider faint halo outside the rim so the glow reads at small size.
  ctx.globalAlpha = 0.22;
  ctx.shadowBlur = 0;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.arc(0, 0, r + 2, -Math.PI * 0.6, Math.PI * 0.15); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.restore();
}

// --- Haven Ring station: a rotating ring with spokes, a docked shuttle, blinking lights.
function drawStation(ctx, t) {
  const s = STATION;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.strokeStyle = 'rgba(160,200,240,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, s.r + 26, 0, Math.PI * 2); ctx.stroke();
  ctx.rotate(t * 0.00012);
  ctx.strokeStyle = '#8fb8dd';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, s.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#c8deF2';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s.r); ctx.stroke();
  }
  // Warm window lights around the ring.
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 3; i++) {
    const a = 0.6 + i * 1.9;
    ctx.beginPath(); ctx.arc(Math.cos(a) * s.r, Math.sin(a) * s.r, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#e8f2fb';
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath(); ctx.arc(0, -s.r, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Docked shuttle, parked off the ring.
  ctx.save();
  ctx.translate(s.x + 42, s.y + 30);
  ctx.rotate(0.6);
  ctx.fillStyle = '#dfe9f2';
  ctx.fillRect(-9, -3, 18, 6);
  ctx.fillStyle = '#4a7fb5';
  ctx.fillRect(4, -3, 5, 6);
  ctx.restore();
  // Blinking beacon.
  if (Math.floor(t / 500) % 2 === 0) {
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath(); ctx.arc(s.x, s.y - s.r - 26, 3, 0, Math.PI * 2); ctx.fill();
  }
}

// --- The derelict freighter near Nix: a broken hull, cold, door open.
function drawDerelict(ctx, t) {
  ctx.save();
  ctx.translate(948, 646);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#4c525c';
  ctx.beginPath();
  ctx.moveTo(-26, -6); ctx.lineTo(10, -8); ctx.lineTo(26, -3); ctx.lineTo(14, 5); ctx.lineTo(-22, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c3038';
  ctx.fillRect(-6, -8, 4, 16);
  ctx.fillStyle = 'rgba(255,190,90,0.8)';
  ctx.fillRect(12, -2, 5, 4);
  ctx.restore();
}

// --- The survey skiff: a big angular hull, solar wings, warm engine glow.
// Drawn ~3x the round-1 size so it reads as a ship, not a speck — the
// brightest small object in every shot, with a thruster trail when burning.
function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.scale(4, 4);
  // Engine glow + thruster trail.
  if (ship.thrusting) {
    for (let i = 0; i < 8; i++) {
      ctx.globalAlpha = 0.5 - i * 0.055;
      ctx.fillStyle = '#ffb020';
      ctx.beginPath(); ctx.arc(-20 - i * 4.5, 0, 3.4 - i * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(-14, 0, 0, -14, 0, 26);
    g.addColorStop(0, 'rgba(255,176,32,0.95)');
    g.addColorStop(0.5, 'rgba(255,120,40,0.45)');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(-14, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-12, -3); ctx.lineTo(-26 - Math.random() * 6, 0); ctx.lineTo(-12, 3);
    ctx.closePath(); ctx.fill();
  }
  // Solar wings.
  ctx.fillStyle = '#2a4a6e';
  ctx.fillRect(-4, -16, 10, 4);
  ctx.fillRect(-4, 12, 10, 4);
  ctx.strokeStyle = '#7fb2e0';
  ctx.lineWidth = 1;
  ctx.strokeRect(-4, -16, 10, 4);
  ctx.strokeRect(-4, 12, 10, 4);
  // Hull.
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(4, -6); ctx.lineTo(-12, -5); ctx.lineTo(-14, 0); ctx.lineTo(-12, 5); ctx.lineTo(4, 6);
  ctx.closePath(); ctx.fill();
  // Shaded underside so the hull reads as a solid, not a flat cut-out.
  ctx.fillStyle = 'rgba(20,40,66,0.28)';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(4, 6); ctx.lineTo(-12, 5); ctx.lineTo(-14, 0); ctx.lineTo(4, 1.5);
  ctx.closePath(); ctx.fill();
  // Panel lines along the hull.
  ctx.strokeStyle = 'rgba(40,70,105,0.55)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(-10, -4.4); ctx.lineTo(3, -5.2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-10, 4.4); ctx.lineTo(3, 5.2); ctx.stroke();
  // Cyan accent stripe down the spine.
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.stroke();
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(8, -3); ctx.lineTo(8, 3); ctx.closePath(); ctx.fill();
  // Canopy with a glint.
  ctx.fillStyle = '#7fc4e8';
  ctx.beginPath(); ctx.arc(6, 0, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(5, -1, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Nav light.
  if (Math.floor(t / 400) % 2 === 0) {
    ctx.fillStyle = '#7dffb0';
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 2, 0, Math.PI * 2); ctx.fill();
  }
}
