// Veyl Reach — boot and frame loop. `?shot=1..4` renders one staged mission
// state on a fixed clock (used for the entry screenshots); without it the
// game runs live and playable.
'use strict';

(function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const shot = parseInt(params.get('shot') || '0', 10);
  resetGame();
  let last = performance.now();
  let fixedT = 12000;
  if (shot >= 1 && shot <= 4) {
    applyShot(shot);
    // One deterministic frame; keep re-rendering it so the page stays put.
    const frame = () => { render(ctx, fixedT); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    return;
  }
  function loop(now) {
    const dt = Math.min(3, (now - last) / 16.7);
    last = now;
    update(dt);
    render(ctx, now);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
