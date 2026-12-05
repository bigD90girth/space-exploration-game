// Veyl Reach — staged screenshot states. Each preset drives the same live
// render pipeline with a fixed clock, so a screenshot is a real render of the
// game with one coherent mission state. Numbers progress logically across
// the four shots: fuel 100 -> 88 -> 61 -> 22, day 1 -> 2 -> 4 -> 7,
// discoveries 0 -> 3 -> 6 -> 9.
//
// Round-2 staging (deep dive §5): mechanics, names and numbers are UNCHANGED.
// Only the composition moves: per-shot world overrides (position/radius) put
// one focal planet per shot and keep every label clear of every other body.
'use strict';

function applyShot(n) {
  resetGame();
  state.log = [];
  if (n === 1) {
    // Cover: Karg dominates the right third; the Lantern is large in the
    // foreground lower-left, engine lit, pointing at Karg; Haven Ring mid-left.
    state.shotWorlds = {
      karg: { x: 880, y: 300, r: 130 },
      voss: { x: 700, y: 580, r: 40 },
    };
    state.ship = { x: 300, y: 500, vx: 0, vy: 0, angle: -0.33, thrusting: true };
    state.fuel = 100; state.day = 1; state.hour = 8;
    logLine('MISSION BRIEF — seven days, one tank of fuel, fourteen sites. Scan first. Fly second.');
    setMessage('CLICK A WORLD TO SET A COURSE · S TO SCAN · E TO SURVEY · R TO REFUEL', 60000);
  } else if (n === 2) {
    // Scan answered: three worlds mapped, three sites already found.
    // The ship burns near Thessa with a visible trail; the scan pulse is out.
    // Ship at (330,300), nose up-right: clear of Thessa's name/tag and clear
    // of Haven Ring's outer ring.
    state.ship = { x: 330, y: 300, vx: 0, vy: 0, angle: -0.7, thrusting: true };
    state.fuel = 88; state.day = 2; state.hour = 14;
    state.scan = { x: 330, y: 300, r: 300, max: VEYL.scanRange };
    state.scanned.thessa = true; state.scanned.mirell = true; state.scanned.ondar = true;
    state.revealed.thessa = true; state.revealed.mirell = true; state.revealed.ondar = true;
    state.found['thessa/Ember Ruins'] = true;
    state.found['thessa/Glass Dunes'] = true;
    state.found['mirell/Tide Vault'] = true;
    state.discoveries = 3;
    logLine('FOUND — TIDE VAULT (MIRELL): pressure dome under the equatorial shelf.');
    logLine('FOUND — GLASS DUNES (THESSA): silica fields fused by old impacts.');
    logLine('FOUND — EMBER RUINS (THESSA): buried habitation ring, pre-collapse.');
    logLine('SCAN PING — 3 worlds mapped, hidden sites marked.');
    setMessage('SCAN ANSWERED — 3 WORLDS MAPPED · SITES MARKED', 60000);
  } else if (n === 3) {
    // The hard call: Pyrel BIG at left-center, fissures glowing under ash,
    // storm halo around the approaching ship, Karg's ring top-right.
    state.shotWorlds = {
      pyrel: { x: 480, y: 470, r: 95 },
      ondar: { x: 280, y: 560, r: 48 },
    };
    state.ship = { x: 660, y: 420, vx: 0, vy: 0, angle: 2.87, thrusting: true };
    state.fuel = 61; state.day = 4; state.hour = 9;
    state.discoveries = 6;
    state.scanned.thessa = true; state.scanned.mirell = true; state.scanned.karg = true;
    state.scanned.ondar = true; state.scanned.voss = true;
    state.revealed.thessa = true; state.revealed.mirell = true; state.revealed.karg = true;
    state.revealed.ondar = true; state.revealed.voss = true;
    state.found['thessa/Ember Ruins'] = true;
    state.found['thessa/Glass Dunes'] = true;
    state.found['mirell/Tide Vault'] = true;
    state.found['mirell/Coral Shelf'] = true;
    state.found['karg/Ring Shepherds'] = true;
    state.found['ondar/Canopy Spires'] = true;
    state.nearWorld = WORLDS[4]; // Pyrel
    logLine('FOUND — CANOPY SPIRES (ONDAR): kilometre trees, hollow at the crown.');
    logLine('FOUND — RING SHEPHERDS (KARG): ice-moon chain herding the outer ring.');
    logLine('FOUND — CORAL SHELF (MIRELL): kilometre-wide reef terraces.');
    logLine('REFUELLED AT MIRELL — TANKS AT 74.');
    setMessage('PYREL — ASH STORM ACTIVE · LAND NOW: 18 FUEL + STORM RISK · OR SKIP AND KEEP 61 FUEL', 60000);
  } else if (n === 4) {
    // The payoff: nine of fourteen sites, day seven, tanks nearly dry.
    // The report panel leaves the map visible at ~60% behind it, Karg and
    // the ship in the uncovered right strip. Ship at (1140,655), nose
    // up-right: clear of Nix's name/tag (end x=1065), of the derelict
    // freighter, and of the log panel (ends y=536).
    state.ship = { x: 1140, y: 655, vx: 0, vy: 0, angle: -0.4, thrusting: false };
    state.fuel = 22; state.day = 7; state.hour = 18;
    state.discoveries = 9;
    for (const w of WORLDS) { state.scanned[w.id] = true; state.revealed[w.id] = true; }
    state.found['thessa/Ember Ruins'] = true;
    state.found['thessa/Glass Dunes'] = true;
    state.found['mirell/Tide Vault'] = true;
    state.found['mirell/Coral Shelf'] = true;
    state.found['karg/Ring Shepherds'] = true;
    state.found['karg/Storm Eye'] = true;
    state.found['ondar/Canopy Spires'] = true;
    state.found['ondar/Root Hollow'] = true;
    state.found['voss/Frost Archive'] = true;
    logLine('FOUND — FROST ARCHIVE (VOSS): signal cache frozen into the cap.');
    logLine('FOUND — ROOT HOLLOW (ONDAR): a cavern network under the forest floor.');
    logLine('FOUND — STORM EYE (KARG): cyclone older than the survey itself.');
    logLine('FOUND — CANOPY SPIRES (ONDAR): kilometre trees, hollow at the crown.');
    logLine('FOUND — RING SHEPHERDS (KARG): ice-moon chain herding the outer ring.');
    logLine('FOUND — CORAL SHELF (MIRELL): kilometre-wide reef terraces.');
    logLine('FOUND — TIDE VAULT (MIRELL): pressure dome under the equatorial shelf.');
    logLine('FOUND — GLASS DUNES (THESSA): silica fields fused by old impacts.');
    logLine('FOUND — EMBER RUINS (THESSA): buried habitation ring, pre-collapse.');
    logLine('MISSION CLOCK EXPIRED — survey window closed.');
    state.mode = 'summary';
    state.summary = { found: 9, total: 14, fuel: 22, worlds: 5 };
  }
}
