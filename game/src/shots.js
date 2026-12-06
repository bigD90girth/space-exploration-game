// Veyl Reach — staged screenshot states. Each preset drives the same live
// render pipeline with a fixed clock, so a screenshot is a real render of the
// game with one coherent mission state.
//
// Round-3 staging: a FULL winning survey — the arc ends 14/14, 7/7 worlds.
// Numbers table (HUD, log, bottom bars and summary all derive from it):
//   shot 1: day 1 08:00, fuel 100, sites 0/14
//   shot 2: day 3 14:00, fuel 78,  sites 5/14 (Thessa x2, Mirell x2, Ondar x1)
//   shot 3: day 5 09:00, fuel 45,  sites 10/14 (+Karg x2, Voss x2, Ondar x1;
//           one refuel at Mirell to 86 is logged, then spent down to 45)
//   shot 4: day 7 18:00, fuel 18,  sites 14/14, 7/7 worlds
// Fuel never rises between shots; the one refuel is logged in shot 3.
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
    // Scan answered: three worlds mapped, five sites already found.
    // The ship burns near Thessa with a visible trail; the scan pulse is out.
    // Ship at (300,320): clear of Thessa's name pill and of Haven Ring.
    state.ship = { x: 300, y: 320, vx: 0, vy: 0, angle: -0.7, thrusting: true };
    state.fuel = 78; state.day = 3; state.hour = 14;
    state.scan = { x: 300, y: 320, r: 300, max: VEYL.scanRange };
    state.scanned.thessa = true; state.scanned.mirell = true; state.scanned.ondar = true;
    state.revealed.thessa = true; state.revealed.mirell = true; state.revealed.ondar = true;
    state.found['thessa/Ember Ruins'] = true;
    state.found['thessa/Glass Dunes'] = true;
    state.found['mirell/Tide Vault'] = true;
    state.found['mirell/Coral Shelf'] = true;
    state.found['ondar/Canopy Spires'] = true;
    state.discoveries = 5;
    logLine('FOUND — EMBER RUINS (THESSA): buried habitation ring, pre-collapse.');
    logLine('FOUND — GLASS DUNES (THESSA): silica fields fused by old impacts.');
    logLine('FOUND — TIDE VAULT (MIRELL): pressure dome under the equatorial shelf.');
    logLine('FOUND — CORAL SHELF (MIRELL): kilometre-wide reef terraces.');
    logLine('FOUND — CANOPY SPIRES (ONDAR): kilometre trees, hollow at the crown.');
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
    state.fuel = 45; state.day = 5; state.hour = 9;
    state.discoveries = 10;
    state.scanned.thessa = true; state.scanned.mirell = true; state.scanned.karg = true;
    state.scanned.ondar = true; state.scanned.voss = true;
    state.revealed.thessa = true; state.revealed.mirell = true; state.revealed.karg = true;
    state.revealed.ondar = true; state.revealed.voss = true;
    state.found['thessa/Ember Ruins'] = true;
    state.found['thessa/Glass Dunes'] = true;
    state.found['mirell/Tide Vault'] = true;
    state.found['mirell/Coral Shelf'] = true;
    state.found['karg/Ring Shepherds'] = true;
    state.found['karg/Storm Eye'] = true;
    state.found['ondar/Canopy Spires'] = true;
    state.found['ondar/Root Hollow'] = true;
    state.found['voss/Frost Archive'] = true;
    state.found['voss/Crack Canyon'] = true;
    state.nearWorld = WORLDS[4]; // Pyrel
    logLine('REFUELLED AT MIRELL — TANKS AT 86.');
    logLine('FOUND — ROOT HOLLOW (ONDAR): a cavern network under the forest floor.');
    logLine('FOUND — CRACK CANYON (VOSS): a rift that glows from below.');
    logLine('FOUND — FROST ARCHIVE (VOSS): signal cache frozen into the cap.');
    logLine('FOUND — STORM EYE (KARG): cyclone older than the survey itself.');
    logLine('FOUND — RING SHEPHERDS (KARG): ice-moon chain herding the outer ring.');
    setMessage('PYREL — ASH STORM ACTIVE · LAND NOW: 18 FUEL + STORM RISK · OR SKIP AND KEEP 45 FUEL', 60000);
  } else if (n === 4) {
    // The payoff: all fourteen sites, day seven, tanks nearly dry.
    // The compact report panel leaves the map visible in the right strip —
    // Karg and the ship show. Ship at (1120,620), nose up-right, engine lit:
    // fully in frame, clear of Nix's labels and of the log panel.
    state.ship = { x: 1120, y: 620, vx: 0, vy: 0, angle: -0.5, thrusting: true };
    state.fuel = 18; state.day = 7; state.hour = 18;
    state.discoveries = 14;
    for (const w of WORLDS) { state.scanned[w.id] = true; state.revealed[w.id] = true; }
    for (const s of SITES) state.found[siteKey(s.world, s.name)] = true;
    logLine('FOUND — QUIET CRATER (NIX): no echo. nothing answers the ping.');
    logLine('FOUND — DERELICT HULL (NIX): a freighter, cold, door open.');
    logLine('FOUND — MAGMA FALLS (PYREL): rivers of melt under a black crust.');
    logLine('FOUND — ASH VENT (PYREL): a vent field that breathes on a clock.');
    logLine('SURVEY COMPLETE — ALL 14 SITES LOGGED. THE REACH IS MAPPED.');
    state.mode = 'summary';
    state.summary = { found: 14, total: 14, fuel: 18, worlds: 7 };
  }
}
