// Qingyun people and creatures: the hero, villagers with quests,
// wandering monsters, and the Cloud Guardian who guards the altar.
'use strict';

function makeHero() {
  return {
    x: 1800, y: 1400, r: 17, speed: 235,
    hp: 100, maxHp: 100, level: 1, xp: 0, xpNext: 60,
    coins: 0, potions: 2, shards: 0,
    face: 1, walkPhase: 0, swing: 0, swingCd: 0, hurtCd: 0, dashCd: 0,
  };
}

const NPCS = [
  {
    name: 'Elder Mei', x: 1705, y: 1210, color: '#7a4a8c', hat: '#e8dcc0',
    lines: [
      'The Cloud Bell shattered into five shards, child.',
      'One rests in each far region. Bring them to the altar.',
      'Herbs mend wounds. Coins buy nothing here but pride.',
    ],
  },
  {
    name: 'Fisher Bo', x: 2430, y: 980, color: '#2e6f8e', hat: '#d9b878',
    lines: [
      'Mirror Lake is calm today. A shard glints on its north shore.',
      'Lake sprites bite. Swing your sword with the mouse!',
    ],
  },
  {
    name: 'Smith Tao', x: 1905, y: 1215, color: '#8c4a2e', hat: '#4a4a4a',
    lines: [
      'Hold Shift to run, Space to dash through trouble.',
      'Press Q for a potion when the red bar runs low.',
      'The Guardian wakes only for a hero carrying five shards.',
    ],
  },
  {
    name: 'Herbalist Lin', x: 900, y: 900, color: '#3f7a4a', hat: '#a8c686',
    lines: [
      'Bamboo Grove hides a shard deep in its green heart.',
      'Green herbs heal you the moment you touch them.',
    ],
  },
];

const MONSTER_KINDS = {
  slime: { hp: 30, speed: 62, dmg: 7, xp: 18, r: 16, color: '#6fbf73', name: 'Moss Slime' },
  wolf: { hp: 45, speed: 118, dmg: 11, xp: 30, r: 17, color: '#7d8590', name: 'Dune Wolf' },
  sprite: { hp: 36, speed: 88, dmg: 9, xp: 26, r: 15, color: '#5fb6c9', name: 'Lake Sprite' },
  wraith: { hp: 60, speed: 96, dmg: 14, xp: 44, r: 18, color: '#b8c9d9', name: 'Snow Wraith' },
  guardian: { hp: 340, speed: 104, dmg: 20, xp: 200, r: 34, color: '#e8e3d5', name: 'Cloud Guardian' },
};

function makeMonsters() {
  const rand = seededRandom(424242);
  const monsters = [];
  const dens = [
    ['slime', 620, 620, 9], ['sprite', 2620, 640, 8],
    ['wolf', 760, 2050, 9], ['wraith', 2900, 1980, 8],
    ['slime', 1500, 1750, 5], ['wolf', 2350, 1650, 5],
    ['sprite', 2050, 620, 4], ['wraith', 1800, 480, 4],
  ];
  for (const [kind, cx, cy, count] of dens) {
    for (let i = 0; i < count; i++) {
      let x = cx, y = cy, guard = 0;
      do {
        x = cx + (rand() * 2 - 1) * 430;
        y = cy + (rand() * 2 - 1) * 330;
      } while ((inLake(x, y) || collides(x, y, 18)) && guard++ < 40);
      const base = MONSTER_KINDS[kind];
      monsters.push({
        kind, x, y, homeX: x, homeY: y,
        hp: base.hp, maxHp: base.hp, r: base.r,
        phase: rand() * Math.PI * 2, wanderT: rand() * 3,
        vx: 0, vy: 0, flash: 0, touchCd: 0, alive: true,
      });
    }
  }
  return monsters;
}

function makeGuardian() {
  const base = MONSTER_KINDS.guardian;
  return {
    kind: 'guardian', x: 1800, y: 300, homeX: 1800, homeY: 300,
    hp: base.hp, maxHp: base.hp, r: base.r,
    phase: 0, wanderT: 0, vx: 0, vy: 0, flash: 0, touchCd: 0,
    alive: true, awake: false,
  };
}

// One monster's brain: wander near home, chase a close hero, bite on touch.
function updateMonster(m, hero, dt, onBite) {
  if (!m.alive) return;
  const base = MONSTER_KINDS[m.kind];
  m.flash = Math.max(0, m.flash - dt * 6);
  m.touchCd = Math.max(0, m.touchCd - dt);
  const dx = hero.x - m.x, dy = hero.y - m.y;
  const dist = Math.hypot(dx, dy);
  const aggro = m.kind === 'guardian' ? (m.awake ? 900 : 0) : 300;
  let mx = 0, my = 0;
  if (dist < aggro && dist > m.r + hero.r - 2) {
    mx = dx / dist; my = dy / dist;
  } else if (m.kind !== 'guardian') {
    m.wanderT -= dt;
    if (m.wanderT <= 0) {
      m.wanderT = 1.6 + Math.random() * 2.4;
      const a = Math.random() * Math.PI * 2;
      const homePull = Math.hypot(m.x - m.homeX, m.y - m.homeY) > 260;
      m.vx = homePull ? (m.homeX - m.x) / 260 : Math.cos(a) * 0.55;
      m.vy = homePull ? (m.homeY - m.y) / 260 : Math.sin(a) * 0.55;
    }
    mx = m.vx; my = m.vy;
  }
  const speed = base.speed * (dist < aggro ? 1 : 0.45);
  const nx = m.x + mx * speed * dt;
  const ny = m.y + my * speed * dt;
  if (!collides(nx, m.y, m.r)) m.x = nx;
  if (!collides(m.x, ny, m.r)) m.y = ny;
  m.phase += dt * (dist < aggro ? 9 : 4);
  if (dist < m.r + hero.r + 4 && m.touchCd <= 0) {
    m.touchCd = 0.9;
    onBite(base.dmg, m);
  }
}
