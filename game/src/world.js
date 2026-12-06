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

// --- planets are 3D now: see src/planets3d.js + src/textures.js.
// The 2D painters lived here through round 3; the WebGL layer renders
// the worlds as spheres with procedural textures instead.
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
