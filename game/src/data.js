// Veyl Reach — world data. Every name, place and site is original fiction.
// The system: one star, seven worlds, fourteen survey sites, three fuel stops.
// Positions are in the 1280x720 star-map coordinate space.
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
    tag: 'EMBER DESERT', base: '#c96a2e', dark: '#7a3413', light: '#f0a35c',
    sites: [
      { name: 'Ember Ruins', note: 'buried habitation ring, pre-collapse' },
      { name: 'Glass Dunes', note: 'silica fields fused by old impacts' },
    ],
  },
  {
    id: 'mirell', name: 'MIRELL', kind: 'ocean', x: 660, y: 178, r: 52,
    tag: 'OCEAN WORLD', base: '#2e6fb8', dark: '#123a6b', light: '#7fc4e8',
    fuelStop: true,
    sites: [
      { name: 'Tide Vault', note: 'pressure dome under the equatorial shelf' },
      { name: 'Coral Shelf', note: 'kilometre-wide reef terraces' },
    ],
  },
  {
    id: 'karg', name: 'KARG', kind: 'ringed', x: 928, y: 208, r: 76,
    tag: 'RINGED GIANT', base: '#c9a35e', dark: '#7d5f2c', light: '#eed49a',
    fuelStop: true,
    sites: [
      { name: 'Ring Shepherds', note: 'ice-moon chain herding the outer ring' },
      { name: 'Storm Eye', note: 'cyclone older than the survey itself' },
    ],
  },
  {
    id: 'voss', name: 'VOSS', kind: 'ice', x: 946, y: 452, r: 40,
    tag: 'ICE WORLD', base: '#a8c8d8', dark: '#5d8296', light: '#eef7fb',
    sites: [
      { name: 'Frost Archive', note: 'signal cache frozen into the cap' },
      { name: 'Crack Canyon', note: 'a rift that glows from below' },
    ],
  },
  {
    id: 'pyrel', name: 'PYREL', kind: 'volcanic', x: 824, y: 522, r: 44,
    tag: 'VOLCANIC — STORM ACTIVE', base: '#3d2a26', dark: '#1c1210', light: '#ff7a2e',
    hazard: { name: 'ASH STORM', cost: 8, hint: 'scan first: a scanned approach finds the calm lane' },
    sites: [
      { name: 'Ash Vent', note: 'a vent field that breathes on a clock' },
      { name: 'Magma Falls', note: 'rivers of melt under a black crust' },
    ],
  },
  {
    id: 'ondar', name: 'ONDAR', kind: 'jungle', x: 516, y: 544, r: 48,
    tag: 'JUNGLE WORLD', base: '#3f7a3a', dark: '#1e4423', light: '#8fce6a',
    sites: [
      { name: 'Canopy Spires', note: 'kilometre trees, hollow at the crown' },
      { name: 'Root Hollow', note: 'a cavern network under the forest floor' },
    ],
  },
  {
    id: 'nix', name: 'NIX', kind: 'rogue', x: 1012, y: 604, r: 26,
    tag: 'ROGUE MOON', base: '#6b6f78', dark: '#33363d', light: '#b9bec8',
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
