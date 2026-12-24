// Qingyun world: one big hand-placed map with five regions to explore.
// Coordinates are world pixels; the camera in main.js shows a window of it.
'use strict';

const WORLD = { w: 3600, h: 2600 };

// Deterministic scatter so every visit finds the same Qingyun.
function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const REGIONS = [
  { name: 'Qingyun Village', x: 1450, y: 1050, r: 520, ground: '#7fae5c', fleck: '#6d9c4e' },
  { name: 'Bamboo Grove', x: 620, y: 620, r: 620, ground: '#5d9c63', fleck: '#4c8a54' },
  { name: 'Mirror Lake', x: 2750, y: 720, r: 640, ground: '#8fbc72', fleck: '#7cab62' },
  { name: 'Ember Dunes', x: 720, y: 2050, r: 680, ground: '#d9b878', fleck: '#c9a45f' },
  { name: 'Snowcap Peak', x: 2900, y: 1980, r: 700, ground: '#dfe9e4', fleck: '#cbdcd2' },
  { name: 'Cloud Altar', x: 1800, y: 330, r: 430, ground: '#9db98a', fleck: '#8aa878' },
];

function regionAt(x, y) {
  // Inside a region's circle beats merely being near a bigger one;
  // among overlapping circles the most deeply entered region wins.
  let best = REGIONS[0], bestScore = Infinity;
  for (const region of REGIONS) {
    const score = Math.hypot(x - region.x, y - region.y) / region.r;
    if (score < bestScore) { bestScore = score; best = region; }
  }
  return best;
}

const LAKE = { x: 2780, y: 760, rx: 430, ry: 265 };
function inLake(x, y) {
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  return dx * dx + dy * dy < 1;
}

// Solid things the hero walks around: houses, trees, rocks, bamboo, cacti.
const SOLIDS = [];
function addSolid(kind, x, y, r) { SOLIDS.push({ kind, x, y, r }); }

// Village houses around the plaza, doors facing the well.
const HOUSES = [
  { x: 1560, y: 1080, w: 150, h: 110, roof: '#a6492f', wall: '#e8dcc0' },
  { x: 1960, y: 1060, w: 140, h: 105, roof: '#7a4a2b', wall: '#efe3c8' },
  { x: 1580, y: 1420, w: 135, h: 100, roof: '#54683f', wall: '#e8dcc0' },
  { x: 1990, y: 1430, w: 150, h: 110, roof: '#a6492f', wall: '#f2e7cd' },
  { x: 1785, y: 930, w: 170, h: 115, roof: '#8c3b2e', wall: '#efe3c8' },
];
for (const house of HOUSES) addSolid('house', house.x + house.w / 2, house.y + house.h / 2, 78);

const WELL = { x: 1800, y: 1280 };
addSolid('well', WELL.x, WELL.y, 34);

function scatter(kind, count, cx, cy, spread, rMin, rMax, seed) {
  const rand = seededRandom(seed);
  let placed = 0, guard = 0;
  while (placed < count && guard++ < count * 30) {
    const x = cx + (rand() * 2 - 1) * spread;
    const y = cy + (rand() * 2 - 1) * spread * 0.78;
    if (x < 70 || y < 70 || x > WORLD.w - 70 || y > WORLD.h - 70) continue;
    if (inLake(x, y)) continue;
    if (Math.hypot(x - 1800, y - 1280) < 300) continue; // keep the plaza open
    if (Math.hypot(x - 1800, y - 330) < 250) continue; // keep the altar clear
    addSolid(kind, x, y, rMin + rand() * (rMax - rMin));
    placed++;
  }
}
scatter('bamboo', 150, 620, 620, 560, 12, 20, 1101);
scatter('pine', 90, 2900, 1980, 620, 20, 30, 2202);
scatter('pine', 60, 1800, 330, 380, 18, 27, 3303);
scatter('tree', 80, 1500, 1500, 900, 22, 34, 4404);
scatter('tree', 45, 2700, 1100, 520, 22, 32, 5505);
scatter('cactus', 55, 720, 2050, 600, 14, 22, 6606);
scatter('rock', 70, 1800, 1300, 1500, 16, 34, 7707);
scatter('rock', 40, 2900, 1980, 560, 20, 40, 8808);

// The five Cloud Shards, one hidden in each far region.
const SHARDS = [
  { x: 430, y: 430, region: 'Bamboo Grove', taken: false },
  { x: 3120, y: 480, region: 'Mirror Lake', taken: false },
  { x: 420, y: 2280, region: 'Ember Dunes', taken: false },
  { x: 3220, y: 2260, region: 'Snowcap Peak', taken: false },
  { x: 1800, y: 240, region: 'Cloud Altar', taken: false },
];

// Healing herbs and coin caches reward wandering off the path.
function scatterPickups(kind, count, seed) {
  const rand = seededRandom(seed);
  const items = [];
  let guard = 0;
  while (items.length < count && guard++ < count * 40) {
    const x = 120 + rand() * (WORLD.w - 240);
    const y = 120 + rand() * (WORLD.h - 240);
    if (inLake(x, y)) continue;
    items.push({ kind, x, y, taken: false, bob: rand() * Math.PI * 2 });
  }
  return items;
}
const PICKUPS = [
  ...scatterPickups('herb', 26, 9101),
  ...scatterPickups('coin', 34, 9202),
  ...scatterPickups('potion', 8, 9303),
];

// Paths worn between the village and every region, drawn under everything.
const PATHS = [
  [[1800, 1280], [1300, 1000], [850, 760], [560, 620]],
  [[1800, 1280], [2250, 1050], [2520, 880], [2680, 800]],
  [[1800, 1280], [1400, 1650], [980, 1950], [720, 2080]],
  [[1800, 1280], [2300, 1600], [2680, 1880], [2900, 2000]],
  [[1800, 1280], [1800, 900], [1800, 560], [1800, 360]],
];

function collides(x, y, radius) {
  if (x < radius + 26 || y < radius + 26) return true;
  if (x > WORLD.w - radius - 26 || y > WORLD.h - radius - 26) return true;
  if (inLake(x, y)) return true;
  for (const solid of SOLIDS) {
    const dx = x - solid.x, dy = y - solid.y;
    const rr = radius + solid.r * 0.62;
    if (dx * dx + dy * dy < rr * rr) return true;
  }
  return false;
}
