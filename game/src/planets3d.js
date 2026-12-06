// Veyl Reach — live 3D planets. A WebGL canvas sits between the 2D
// background canvas and the 2D overlay canvas: it renders ONLY the seven
// worlds as real spheres (three.js, vendored three.min.js, no network).
// Everything else — starfield, station, ship, HUD, log, labels — stays 2D,
// so the game, its staging and its numbers are unchanged.
//
// The camera is orthographic with a fixed 1280x720 layout, so a planet's
// screen position is exactly its map position and the 2D label anchors
// match the spheres. One directional light from the top-right gives every
// world a real terminator; each sphere spins slowly on its own axis.
// In staged-shot mode (?shot=1..4) the clock is fixed at 12000 ms, exactly
// like the 2D loop, so every render is deterministic.
import * as THREE from 'three';
import { planetMaps, cloudTexture, ringTexture, ashTexture } from './textures.js';

const W = 1280, H = 720;
const FIXED_T = 12000;

let renderer = null;
let scene = null;
let camera = null;
let planetGroups = [];
let ready = false;

try {
  const glCanvas = document.getElementById('gl');
  renderer = new THREE.WebGLRenderer({
    canvas: glCanvas, alpha: true, antialias: true, preserveDrawingBuffer: true,
  });
  renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  glCanvas.dataset.status = 'ok';

  scene = new THREE.Scene();
  // Orthographic, screen space: x right, y up, so a map point (x, y) sits
  // at GL (x, 720 - y). The camera looks straight down -Z at the map.
  camera = new THREE.OrthographicCamera(0, W, H, 0, -1000, 1000);
  camera.position.set(0, 0, 100);
  camera.lookAt(0, 0, 0);

  // One light for the whole system, from the top-right — the star's side.
  // The night side keeps a little ambient so the texture still reads there.
  const sun = new THREE.DirectionalLight(0xfff2d0, 2.2);
  sun.position.set(400, 500, 600);
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0x223044, 0.6));
} catch (err) {
  // No WebGL on this machine: the 2D game still plays, the planets just
  // do not render. Never let the 3D layer break the game.
  const glCanvas = document.getElementById('gl');
  if (glCanvas) glCanvas.dataset.status = 'fail';
}

// --- atmosphere: a fresnel shell (crisp glowing limb) plus a soft sprite
// halo, both in the world's sky color — the same two-part glow the 2D
// version painted, now wrapped on a sphere.
const ATMOS_VERT = [
  'varying vec3 vNormal;',
  'void main() {',
  '  vNormal = normalize(normalMatrix * normal);',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}',
].join('\n');
const ATMOS_FRAG = [
  'varying vec3 vNormal;',
  'uniform vec3 uColor;',
  'void main() {',
  // Front faces: the normal points at the camera at the disc centre
  // (dot = 1, no glow) and sideways at the limb (dot = 0, full glow).
  '  float intensity = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);',
  '  gl_FragColor = vec4(uColor, 1.0) * intensity;',
  '}',
].join('\n');

function atmosphereShell(color, radius) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) } },
    vertexShader: ATMOS_VERT,
    fragmentShader: ATMOS_FRAG,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
  });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
  shell.renderOrder = 3;
  return shell;
}

function haloSprite(color, radius) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.18)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex, color: new THREE.Color(color),
    blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.8,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(radius * 2.9, radius * 2.9, 1);
  sprite.renderOrder = 2;
  return sprite;
}

function toTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// --- one planet: a group scaled by the world's radius, so staged shots
// that resize a world (Karg at r=130 in the cover) just work.
function buildPlanet(w) {
  const group = new THREE.Group();
  const maps = planetMaps(w);
  let material;
  if (w.kind === 'ocean') {
    // Phong: a real specular glint from the sun on Mirell's oceans.
    material = new THREE.MeshPhongMaterial({
      map: toTexture(maps.map), shininess: 60, specular: new THREE.Color(0x99bbdd),
    });
  } else if (w.kind === 'volcanic') {
    // The fissures glow: the emissive map is the same cracks, on black.
    material = new THREE.MeshStandardMaterial({
      map: toTexture(maps.map),
      emissiveMap: toTexture(maps.emissive),
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 1.1,
      roughness: 1.0,
      metalness: 0,
    });
  } else {
    material = new THREE.MeshStandardMaterial({
      map: toTexture(maps.map), roughness: 0.95, metalness: 0,
    });
  }
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
  sphere.renderOrder = 0;
  group.add(sphere);

  // Cloud shell for the ocean world, spinning a touch faster than the sea.
  let clouds = null;
  if (w.kind === 'ocean') {
    clouds = new THREE.Mesh(
      new THREE.SphereGeometry(1.035, 48, 32),
      new THREE.MeshStandardMaterial({
        map: toTexture(cloudTexture()), transparent: true, opacity: 0.85,
        roughness: 1, metalness: 0, depthWrite: false,
      })
    );
    clouds.renderOrder = 1;
    group.add(clouds);
  }

  // Karg's rings: a flat annulus in the equatorial plane, tilted near
  // edge-on (1.35 rad) and slanted -0.32 in the screen plane — the same
  // ellipse the 2D version drew, but now the back half really passes
  // behind the planet and the front half really crosses its face.
  if (w.kind === 'ringed') {
    const ringGroup = new THREE.Group();
    ringGroup.rotation.z = -0.32;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.25, 1.95, 64, 1),
      new THREE.MeshBasicMaterial({
        map: toTexture(ringTexture()), transparent: true,
        side: THREE.DoubleSide, depthWrite: false,
      })
    );
    ring.rotation.x = 1.35;
    ring.renderOrder = 1;
    ringGroup.add(ring);
    group.add(ringGroup);
  }

  // Ash puffs drifting over Pyrel's limb: soft sprites just off the surface.
  const ashSprites = [];
  if (w.kind === 'volcanic') {
    const ashTex = toTexture(ashTexture());
    const seeds = [0.3, 1.1, 1.9, 2.6, 3.4, 4.4, 5.3];
    for (let i = 0; i < 7; i++) {
      const mat = new THREE.SpriteMaterial({
        map: ashTex, color: new THREE.Color(0x9aa0aa),
        transparent: true, opacity: 0.8, depthWrite: false,
      });
      const s = new THREE.Sprite(mat);
      const a = seeds[i];
      s.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.7, 0.55);
      s.scale.set(0.7, 0.55, 1);
      s.renderOrder = 1;
      s.userData.baseAngle = a;
      group.add(s);
      ashSprites.push(s);
    }
  }

  group.add(haloSprite(w.light, 1));
  group.add(atmosphereShell(w.light, 1.12));

  return {
    world: w,
    group,
    sphere,
    clouds,
    ashSprites,
    // Spin: slow worlds turn barely, small ones a little faster. Karg's
    // base rotation puts its storm eye on the lower-right of the disc.
    baseRot: w.kind === 'ringed' ? -2.0 : 0.4,
    spin: w.kind === 'ringed' ? 0.008 : w.r < 30 ? 0.03 : 0.02,
    cloudSpin: 0.03,
  };
}

function buildScene() {
  if (!scene) return;
  for (const w of WORLDS) {
    const p = buildPlanet(w);
    scene.add(p.group);
    planetGroups.push(p);
  }
  ready = true;
}

// Staged positions come from the same shotWorld() the 2D layer uses, so a
// sphere is always exactly where its label anchor is.
function currentTime() {
  const shot = parseInt(new URLSearchParams(window.location.search).get('shot') || '0', 10);
  return shot >= 1 && shot <= 4 ? FIXED_T : performance.now();
}

function renderGL(t) {
  if (!ready || !renderer) return;
  const seconds = t / 1000;
  for (const p of planetGroups) {
    const sw = shotWorld(p.world);
    p.group.position.set(sw.x, H - sw.y, 0);
    p.group.scale.setScalar(sw.r);
    p.sphere.rotation.y = p.baseRot + p.spin * seconds;
    if (p.clouds) p.clouds.rotation.y = p.baseRot + p.cloudSpin * seconds;
    for (const s of p.ashSprites) {
      const a = s.userData.baseAngle + seconds * 0.01;
      s.position.set(Math.cos(a) * 0.95, Math.sin(a) * 0.7, 0.55);
    }
  }
  renderer.render(scene, camera);
}

buildScene();
(function loop() {
  renderGL(currentTime());
  requestAnimationFrame(loop);
})();
