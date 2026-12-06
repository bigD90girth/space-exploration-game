// Veyl Reach — procedural 3D planet textures. Every texture is painted in
// code on a canvas, never loaded: the same palettes and the same seeded
// random as the 2D painters they replace, so the worlds keep their round-3
// look — but as equirectangular maps wrapped on real spheres, with a real
// terminator from the scene light instead of a painted one.
//
// A texture is 512x256 (Karg 1024x512): u runs around the equator, v runs
// pole to pole. No baked lighting is painted in — the directional light does
// that. Only albedo: bands, craters, clouds, fissures, cracks.
'use strict';

// Local seeded random (same algorithm as world.js) — textures must render
// identically on every load, or the screenshots would never match.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// --- desert (Thessa): dune bands warped by a sine, craters with lit rims.
function paintDesertMap(ctx, w, W, H) {
  ctx.fillStyle = w.base; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(240,163,92,0.5)';
  for (let i = 0; i < 6; i++) {
    const y0 = (i * H) / 6;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y0 + Math.sin(x * 0.02 + i * 1.7) * 5);
    ctx.lineTo(W, y0 + H / 14);
    for (let x = W; x >= 0; x -= 8) ctx.lineTo(x, y0 + H / 14 + Math.sin(x * 0.02 + i * 1.7) * 5);
    ctx.closePath(); ctx.fill();
  }
  const cr = mulberry32(11);
  for (let i = 0; i < 26; i++) {
    const x = cr() * W, y = cr() * H, rr = 2 + cr() * 6;
    ctx.fillStyle = 'rgba(122,52,19,0.55)';
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,163,92,0.4)';
    ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

// --- ocean (Mirell): deep blue with cloud swirls and polar caps. The
// specular glint is NOT painted — the Phong material gives a real one.
function paintOceanMap(ctx, w, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, w.light); g.addColorStop(0.5, w.base); g.addColorStop(1, w.dark);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  const cr = mulberry32(17);
  for (let i = 0; i < 12; i++) {
    const x = cr() * W, y = H * 0.15 + cr() * H * 0.7, r = 12 + cr() * 26;
    ctx.beginPath(); ctx.arc(x, y, r, 0.3 + cr(), Math.PI * (1.1 + cr() * 0.5)); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(240,248,255,0.9)';
  ctx.beginPath(); ctx.ellipse(W / 2, 4, W * 0.3, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(W / 2, H - 4, W * 0.3, 8, 0, 0, Math.PI * 2); ctx.fill();
}

// --- ringed giant (Karg): sine-warped bands, a storm eye, and the ring's
// shadow baked as a dark sine band across the equator — the ring plane is
// tilted 0.32 rad, so its shadow crosses the sphere on a sine in longitude.
function paintRingedMap(ctx, w, W, H) {
  const bands = ['#d9b380', '#b98d54', '#e8d5a8', '#8a6a3f', '#d9b380'];
  for (let i = 0; i < 5; i++) {
    const y0 = (i * H) / 5;
    ctx.fillStyle = bands[i];
    ctx.beginPath();
    ctx.moveTo(0, y0);
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y0 + Math.sin(x * 0.02 + i * 1.7) * 4);
    ctx.lineTo(W, y0 + H / 5);
    for (let x = W; x >= 0; x -= 8) ctx.lineTo(x, y0 + H / 5 + Math.sin(x * 0.02 + i * 1.7) * 4);
    ctx.closePath(); ctx.fill();
  }
  // Storm eye: a pale oval with a darker core, off-centre so it reads at any rotation.
  ctx.fillStyle = 'rgba(255,220,160,0.85)';
  ctx.beginPath(); ctx.ellipse(W * 0.62, H * 0.62, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(200,150,90,0.7)';
  ctx.beginPath(); ctx.ellipse(W * 0.62, H * 0.62, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  // Ring shadow: a soft dark band following the tilted ring plane.
  ctx.strokeStyle = 'rgba(4,6,12,0.38)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = H * 0.46 + Math.sin((x / W) * Math.PI * 2) * H * 0.09;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(4,6,12,0.2)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = H * 0.52 + Math.sin((x / W) * Math.PI * 2) * H * 0.09;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// --- ice (Voss): pale ice with a red-brown crack web glowing from below.
function paintIceMap(ctx, w, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, w.light); g.addColorStop(1, w.base);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(138,90,59,1.0)';
  ctx.lineWidth = 3;
  const cr = mulberry32(23);
  // A crack WEB: short segments at random angles, branching — never long
  // horizontal lines, which wrap the sphere as latitude stripes.
  for (let i = 0; i < 26; i++) {
    const x = cr() * W, y = cr() * H;
    const ang = cr() * Math.PI * 2;
    const len = 14 + cr() * 42;
    const bend = (cr() - 0.5) * 18;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(ang) * len * 0.5 - Math.sin(ang) * bend,
      y + Math.sin(ang) * len * 0.5 + Math.cos(ang) * bend,
      x + Math.cos(ang) * len,
      y + Math.sin(ang) * len
    );
    ctx.stroke();
  }
  // A few longer rifts for scale.
  for (let i = 0; i < 4; i++) {
    const x = cr() * W, y = cr() * H;
    const ang = cr() * Math.PI;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * 90, y + Math.sin(ang) * 90);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.ellipse(W / 2, 8, W * 0.25, 10, 0, 0, Math.PI * 2); ctx.fill();
}

// --- volcanic (Pyrel): basalt with jagged glowing fissures. The fissure
// polylines are generated ONCE (same seed) and drawn into both the albedo
// map and the emissive map, so the glow sits exactly on the cracks.
function volcanicFissures(W, H) {
  const cr = mulberry32(47);
  const fissures = [];
  for (let i = 0; i < 7; i++) {
    // Short cracks, never the full width: a crack that wraps the whole
    // sphere reads as a stripe, not a fissure. Each starts and ends at a
    // random longitude, with heavy vertical jitter and two diagonals.
    const y = H * 0.1 + i * H * 0.12;
    const diag = i === 2 || i === 5;
    const x0 = W * (0.05 + cr() * 0.4);
    const x1 = W * (0.55 + cr() * 0.4);
    const pts = [];
    for (let j = 0; j <= 5; j++) {
      pts.push([
        x0 + ((x1 - x0) * j) / 5,
        y + (cr() - 0.5) * H * 0.16 + (diag ? (j - 2) * H * 0.05 : 0),
      ]);
    }
    fissures.push(pts);
  }
  return fissures;
}
function drawFissures(ctx, fissures, core, glow, width) {
  for (const pts of fissures) {
    ctx.strokeStyle = glow;
    ctx.lineWidth = width + 3;
    ctx.shadowColor = '#ff5a00';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    pts.forEach((p, j) => { if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
    ctx.strokeStyle = core;
    ctx.lineWidth = width;
    ctx.shadowBlur = 0;
    ctx.beginPath();
    pts.forEach((p, j) => { if (j === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}
function paintVolcanicMaps(w, W, H) {
  const map = newCanvas(W, H);
  const mctx = map.getContext('2d');
  // Basalt light enough to read under the scene light: the round-3 2D
  // painter could use near-black because it painted its own light, but a
  // 3D albedo of #1a1210 under a directional light renders as a hole.
  // Lift the rock to dark brown and mottle it so the lit side has texture.
  mctx.fillStyle = '#2e1c12'; mctx.fillRect(0, 0, W, H);
  const mc = mulberry32(53);
  for (let i = 0; i < 22; i++) {
    mctx.fillStyle = i % 2 ? 'rgba(58,36,24,0.7)' : 'rgba(22,13,8,0.7)';
    mctx.beginPath();
    mctx.ellipse(mc() * W, mc() * H, 12 + mc() * 34, 8 + mc() * 18, mc() * 3, 0, Math.PI * 2);
    mctx.fill();
  }
  // Lava glow pooling on the night side.
  const lg = mctx.createRadialGradient(W * 0.3, H * 0.7, 0, W * 0.3, H * 0.7, W * 0.3);
  lg.addColorStop(0, 'rgba(255,90,31,0.35)');
  lg.addColorStop(1, 'rgba(255,90,31,0)');
  mctx.fillStyle = lg; mctx.fillRect(0, 0, W, H);
  const fissures = volcanicFissures(W, H);
  drawFissures(mctx, fissures, '#ffc21a', '#ff5a1f', 2);
  const emissive = newCanvas(W, H);
  const ectx = emissive.getContext('2d');
  ectx.fillStyle = '#000000'; ectx.fillRect(0, 0, W, H);
  drawFissures(ectx, fissures, '#ff8a2a', '#ff3a00', 3);
  return { map, emissive };
}

// --- jungle (Ondar): green with canopy blobs and a river vein.
function paintJungleMap(ctx, w, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, w.light); g.addColorStop(0.5, w.base); g.addColorStop(1, w.dark);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const cr = mulberry32(31);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(87,168,79,0.85)' : 'rgba(27,77,30,0.8)';
    ctx.beginPath();
    ctx.ellipse(cr() * W, cr() * H, 16 + cr() * 30, 10 + cr() * 16, cr() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // River vein: short and diagonal, never a full-width horizontal line
  // (that wraps the sphere as a stripe). A tributary that cuts one corner.
  ctx.strokeStyle = '#8fd0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.62);
  ctx.bezierCurveTo(W * 0.3, H * 0.42, W * 0.45, H * 0.58, W * 0.62, H * 0.3);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.4, H * 0.5);
  ctx.bezierCurveTo(W * 0.5, H * 0.62, W * 0.58, H * 0.68, W * 0.66, H * 0.78);
  ctx.stroke();
}

// --- rogue moon (Nix): dull grey, cratered, deliberately the dullest body.
function paintRogueMap(ctx, w, W, H) {
  ctx.fillStyle = w.base; ctx.fillRect(0, 0, W, H);
  const cr = mulberry32(59);
  for (let i = 0; i < 30; i++) {
    const x = cr() * W, y = cr() * H, rr = 1.5 + cr() * 5;
    ctx.fillStyle = 'rgba(51,54,61,0.8)';
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(160,168,180,0.35)';
    ctx.beginPath(); ctx.arc(x - rr * 0.3, y - rr * 0.3, rr * 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

// --- cloud shell (Mirell): transparent canvas, white swirls only — wrapped
// on a slightly larger sphere that spins a touch faster than the surface.
export function cloudTexture() {
  const W = 512, H = 256;
  const c = newCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 4;
  const cr = mulberry32(71);
  for (let i = 0; i < 14; i++) {
    const x = cr() * W, y = H * 0.1 + cr() * H * 0.8, r = 14 + cr() * 30;
    ctx.beginPath(); ctx.arc(x, y, r, cr() * 2, Math.PI * (1 + cr())); ctx.stroke();
  }
  return c;
}

// --- Karg's rings: concentric annuli in tan and grey, alpha varying by
// radius, drawn on a square canvas the RingGeometry maps across its plane.
export function ringTexture() {
  const S = 512;
  const c = newCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  const cr = mulberry32(83);
  // Thin bright arcs only — the ring reads as two fine strokes, the way
  // the 2D version drew it. A wide textured band looks like a ribbon.
  const bands = [
    [0.84, 0.89, 'rgba(232,217,176,0.9)'],
    [0.90, 0.93, 'rgba(200,170,110,0.4)'],
    [0.94, 1.0, 'rgba(238,212,154,0.75)'],
  ];
  for (const [r0, r1, col] of bands) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, r1 * S * 0.5, 0, Math.PI * 2);
    ctx.arc(S / 2, S / 2, r0 * S * 0.5, 0, Math.PI * 2, true);
    ctx.fill();
  }
  // Fine gaps between the bands.
  ctx.strokeStyle = 'rgba(20,16,8,0.5)';
  ctx.lineWidth = 2;
  for (const r of [0.895, 0.935]) {
    ctx.beginPath(); ctx.arc(S / 2, S / 2, r * S * 0.5, 0, Math.PI * 2); ctx.stroke();
  }
  return c;
}

// --- ash puff (Pyrel): one soft grey blob, reused as a sprite above the limb.
export function ashTexture() {
  const S = 128;
  const c = newCanvas(S, S);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(165,171,183,0.7)');
  g.addColorStop(0.6, 'rgba(120,127,141,0.38)');
  g.addColorStop(1, 'rgba(107,114,128,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
  return c;
}

// --- dispatcher: one world's maps. Karg gets a bigger texture — it is the
// hero planet, twice the screen size of the others in the cover shot.
export function planetMaps(w) {
  const W = w.kind === 'ringed' ? 1024 : 512;
  const H = W / 2;
  const c = newCanvas(W, H);
  const ctx = c.getContext('2d');
  switch (w.kind) {
    case 'desert': paintDesertMap(ctx, w, W, H); return { map: c };
    case 'ocean': paintOceanMap(ctx, w, W, H); return { map: c };
    case 'ringed': paintRingedMap(ctx, w, W, H); return { map: c };
    case 'ice': paintIceMap(ctx, w, W, H); return { map: c };
    case 'volcanic': return paintVolcanicMaps(w, W, H);
    case 'jungle': paintJungleMap(ctx, w, W, H); return { map: c };
    case 'rogue': paintRogueMap(ctx, w, W, H); return { map: c };
    default: paintDesertMap(ctx, w, W, H); return { map: c };
  }
}
