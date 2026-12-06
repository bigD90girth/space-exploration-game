// Veyl Reach — boot and frame loop. `?shot=1..4` renders one staged mission
// state on a fixed clock (used for the entry screenshots); without it the
// game runs live and playable.
'use strict';

(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  // The background (starfield, nebulae, star) paints on its own canvas
  // underneath the WebGL planet layer; this canvas is the overlay.
  const bgCanvas = document.getElementById('bg');
  const bgCtx = bgCanvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = parseInt(params.get('shot') || '0', 10);
  resetGame();
  let last = performance.now();
  let fixedT = 12000;
  if (shot >= 1 && shot <= 4) {
    applyShot(shot);
    // One deterministic frame; keep re-rendering it so the page stays put.
    const frame = () => { renderBackground(bgCtx, fixedT); render(ctx, fixedT); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    return;
  }
  function loop(now) {
    const dt = Math.min(3, (now - last) / 16.7);
    last = now;
    update(dt);
    renderBackground(bgCtx, now);
    render(ctx, now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
