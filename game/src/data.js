// Veyl Reach — world data. Every name, place and site is original fiction.
// The system: one star, seven worlds, fourteen survey sites, three fuel stops.
// Positions are in the 1280x720 star-map coordinate space.
// Palettes per the round-2 deep dive (§4): saturated, non-Earth, one
// unmistakable palette per world — never two worlds in similar hues.
'use strict';

const VEYL = {
  systemName: 'VEYL REACH',
  shipName: 'SSV LANTERN',
  mission: 'SURVEYOR-1',
  days: 7,
  fuelMax: 100,
  scanCost: 4,
  scanRange: 430,
  surveyHours: 6,
  jumpHours: 2,
  refuelHours: 4,
};

// Worlds: x, y, radius, kind drives the painter, palette drives the look.
const WORLDS = [
  {
    id: 'thessa', name: 'THESSA', kind: 'desert', x: 420, y: 196, r: 46,
    tag: 'EMBER DESERT', base: '#c2703d', dark: '#7a3f1c', light: '#e8a56b',
    sites: [
      { name: 'Ember Ruins', note: 'buried habitation ring, pre-collapse' },
      { name: 'Glass Dunes', note: 'silica fields fused by old impacts' },
    ],
  },
  {
    id: 'mirell', name: 'MIRELL', kind: 'ocean', x: 660, y: 178, r: 52,
    tag: 'OCEAN WORLD', base: '#1d6fb8', dark: '#0b3d91', light: '#7cc4e8',
    fuelStop: true,
    sites: [
      { name: 'Tide Vault', note: 'pressure dome under the equatorial shelf' },
      { name: 'Coral Shelf', note: 'kilometre-wide reef terraces' },
    ],
  },
  {
    id: 'karg', name: 'KARG', kind: 'ringed', x: 928, y: 208, r: 76,
    tag: 'RINGED GIANT', base: '#b98d54', dark: '#8a6a3f', light: '#e8d5a8',
    fuelStop: true,
    sites: [
      { name: 'Ring Shepherds', note: 'ice-moon chain herding the outer ring' },
      { name: 'Storm Eye', note: 'cyclone older than the survey itself' },
    ],
  },
  {
    id: 'voss', name: 'VOSS', kind: 'ice', x: 946, y: 452, r: 40,
    tag: 'ICE WORLD', base: '#dcebf5', dark: '#9db8d2', light: '#eef7fb',
    sites: [
      { name: 'Frost Archive', note: 'signal cache frozen into the cap' },
      { name: 'Crack Canyon', note: 'a rift that glows from below' },
    ],
  },
  {
    id: 'pyrel', name: 'PYREL', kind: 'volcanic', x: 824, y: 522, r: 44,
    tag: 'VOLCANIC — STORM ACTIVE', base: '#1a1210', dark: '#0a0705', light: '#ff5a1f',
    hazard: { name: 'ASH STORM', cost: 8, hint: 'scan first: a scanned approach finds the calm lane' },
    sites: [
      { name: 'Ash Vent', note: 'a vent field that breathes on a clock' },
      { name: 'Magma Falls', note: 'rivers of melt under a black crust' },
    ],
  },
  {
    id: 'ondar', name: 'ONDAR', kind: 'jungle', x: 516, y: 544, r: 48,
    tag: 'JUNGLE WORLD', base: '#2f7d32', dark: '#1b4d1e', light: '#57a84f',
    sites: [
      { name: 'Canopy Spires', note: 'kilometre trees, hollow at the crown' },
      { name: 'Root Hollow', note: 'a cavern network under the forest floor' },
    ],
  },
  {
    id: 'nix', name: 'NIX', kind: 'rogue', x: 1012, y: 590, r: 26,
    tag: 'ROGUE MOON', base: '#6b7280', dark: '#4b5563', light: '#b9bec8',
    sites: [
      { name: 'Derelict Hull', note: 'a freighter, cold, door open' },
      { name: 'Quiet Crater', note: 'no echo. nothing answers the ping.' },
    ],
  },
];

// Haven Ring station: the home fuel stop, left side of the map.
const STATION = { x: 178, y: 362, r: 30, name: 'HAVEN RING', fuelStop: true };

// All fourteen sites flattened, in survey order.
const SITES = [];
WORLDS.forEach((w) => {
  w.sites.forEach((s) => SITES.push({ world: w.id, worldName: w.name, name: s.name, note: s.note }));
});
