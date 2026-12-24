// Qingyun main: input, camera, quest state, combat, day cycle,
// particles, HUD, minimap, and the title / victory / defeat screens.
'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW = { w: canvas.width, h: canvas.height };

let state = 'title'; // title | play | talk | pause | win | dead

// Three difficulties, picked on the title screen (click or keys 1/2/3).
// Hard hits harder and pays more; Easy is a gentle stroll with a sword.
const DIFFICULTIES = [
  { id: 'easy', label: '🌱 Easy', hurt: 0.45, sword: 1.35, reward: 0.8, heal: 1.6, potions: 4,
    blurb: 'Gentle monsters, strong sword, 4 potions' },
  { id: 'normal', label: '⚔ Normal', hurt: 1, sword: 1, reward: 1, heal: 1, potions: 2,
    blurb: 'The quest as the Elder intended' },
  { id: 'hard', label: '🔥 Hard', hurt: 1.7, sword: 0.85, reward: 1.8, heal: 0.7, potions: 1,
    blurb: 'Brutal bites, rich rewards, 1 potion' },
];
let difficulty = DIFFICULTIES[1];
let hero = makeHero();
let monsters = makeMonsters();
let guardian = makeGuardian();
let particles = [];
let floaters = [];
let message = '';
let messageT = 0;
let talkNpc = null;
let talkIndex = 0;
let dayT = 0.32; // 0 dawn .. 1 next dawn
let elapsed = 0;
let kills = 0;
let regionName = 'Qingyun Village';
let regionBannerT = 0;
const keys = {};
const mouse = { x: VIEW.w / 2, y: VIEW.h / 2, down: false };

function resetGame() {
  hero = makeHero();
  hero.potions = difficulty.potions;
  monsters = makeMonsters();
  guardian = makeGuardian();
  particles = []; floaters = []; kills = 0; elapsed = 0; dayT = 0.32;
  for (const shard of SHARDS) shard.taken = false;
  for (const pickup of PICKUPS) pickup.taken = false;
  regionName = 'Qingyun Village';
  say('Find the 5 Cloud Shards — one in each far region!');
}

function say(text) { message = text; messageT = 4.2; }

function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * (speed || 130);
    particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      life: 0.55 + Math.random() * 0.5, color, size: 2 + Math.random() * 4,
    });
  }
}

function floater(x, y, text, color) {
  floaters.push({ x, y, text, color: color || '#fff', life: 1.15 });
}

function gainXp(amount) {
  hero.xp += amount;
  while (hero.xp >= hero.xpNext) {
    hero.xp -= hero.xpNext;
    hero.level++;
    hero.xpNext = Math.round(hero.xpNext * 1.45);
    hero.maxHp += 16;
    hero.hp = hero.maxHp;
    burst(hero.x, hero.y - 16, '#ffd95e', 34, 170);
    floater(hero.x, hero.y - 56, 'LEVEL ' + hero.level + '!', '#ffd95e');
    say('Level ' + hero.level + '! Your sword arm grows stronger.');
  }
}

function hurtHero(rawDmg, from) {
  if (hero.hurtCd > 0 || state !== 'play') return;
  const dmg = Math.max(1, Math.round(rawDmg * difficulty.hurt));
  hero.hp -= dmg;
  hero.hurtCd = 0.65;
  burst(hero.x, hero.y - 12, '#e84a4a', 10, 120);
  floater(hero.x, hero.y - 44, '-' + dmg, '#ff8a7a');
  if (from) {
    const a = Math.atan2(hero.y - from.y, hero.x - from.x);
    const nx = hero.x + Math.cos(a) * 26, ny = hero.y + Math.sin(a) * 26;
    if (!collides(nx, hero.y, hero.r)) hero.x = nx;
    if (!collides(hero.x, ny, hero.r)) hero.y = ny;
  }
  if (hero.hp <= 0) {
    hero.hp = 0;
    state = 'dead';
    burst(hero.x, hero.y - 12, '#b8c9d9', 44, 190);
  }
}

function camera() {
  return {
    x: Math.max(0, Math.min(WORLD.w - VIEW.w, hero.x - VIEW.w / 2)),
    y: Math.max(0, Math.min(WORLD.h - VIEW.h, hero.y - VIEW.h / 2)),
  };
}

function aimAngle(cam) {
  return Math.atan2(mouse.y + cam.y - (hero.y - 8), mouse.x + cam.x - hero.x);
}

function swingSword(cam) {
  if (hero.swingCd > 0) return;
  hero.swing = 0.22;
  hero.swingCd = 0.34;
  const aim = aimAngle(cam);
  const reach = 86;
  const targets = [...monsters, guardian];
  for (const m of targets) {
    if (!m.alive) continue;
    if (m.kind === 'guardian' && !guardian.awake) continue;
    const dx = m.x - hero.x, dy = m.y - hero.y;
    const dist = Math.hypot(dx, dy);
    if (dist > reach + m.r) continue;
    let diff = Math.atan2(dy, dx) - aim;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    const dmg = Math.round((16 + hero.level * 5 + Math.random() * 7) * difficulty.sword);
    m.hp -= dmg;
    m.flash = 1;
    floater(m.x, m.y - m.r - 34, String(dmg), '#ffe9a8');
    burst(m.x, m.y - 8, MONSTER_KINDS[m.kind].color, 9, 130);
    const push = m.kind === 'guardian' ? 4 : 20;
    const nx = m.x + (dx / (dist || 1)) * push;
    const ny = m.y + (dy / (dist || 1)) * push;
    if (!collides(nx, m.y, m.r)) m.x = nx;
    if (!collides(m.x, ny, m.r)) m.y = ny;
    if (m.hp <= 0) killMonster(m);
  }
}

function killMonster(m) {
  m.alive = false;
  kills++;
  const base = MONSTER_KINDS[m.kind];
  burst(m.x, m.y - 8, base.color, 30, 180);
  burst(m.x, m.y - 8, '#ffd95e', 12, 130);
  const xpGain = Math.round(base.xp * difficulty.reward);
  floater(m.x, m.y - 52, '+' + xpGain + ' XP', '#a8e6a1');
  gainXp(xpGain);
  const coins = Math.round((m.kind === 'guardian' ? 120 : 3 + Math.random() * 8) * difficulty.reward);
  hero.coins += coins;
  floater(m.x, m.y - 72, '+' + coins + ' coins', '#ffd95e');
  if (m.kind === 'guardian') {
    state = 'win';
    say('The Cloud Bell rings again over Qingyun!');
  } else if (Math.random() < 0.3) {
    hero.potions++;
    floater(m.x, m.y - 92, '+1 potion (Q)', '#ff9aa8');
  }
}

function update(dt) {
  elapsed += dt;
  dayT = (dayT + dt / 240) % 1; // a full day every four minutes
  messageT = Math.max(0, messageT - dt);
  regionBannerT = Math.max(0, regionBannerT - dt);
  hero.swing = Math.max(0, hero.swing - dt);
  hero.swingCd = Math.max(0, hero.swingCd - dt);
  hero.hurtCd = Math.max(0, hero.hurtCd - dt);
  hero.dashCd = Math.max(0, hero.dashCd - dt);

  let mx = 0, my = 0;
  if (keys['a'] || keys['arrowleft']) mx -= 1;
  if (keys['d'] || keys['arrowright']) mx += 1;
  if (keys['w'] || keys['arrowup']) my -= 1;
  if (keys['s'] || keys['arrowdown']) my += 1;
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    mx /= len; my /= len;
    const sprint = keys['shift'] ? 1.55 : 1;
    const dashing = keys[' '] && hero.dashCd <= 0;
    if (dashing) {
      hero.dashCd = 1.1;
      burst(hero.x, hero.y, '#cfe8dd', 14, 90);
    }
    const speed = hero.speed * sprint * (dashing ? 3.1 : 1);
    const nx = hero.x + mx * speed * dt;
    const ny = hero.y + my * speed * dt;
    if (!collides(nx, hero.y, hero.r)) hero.x = nx;
    if (!collides(hero.x, ny, hero.r)) hero.y = ny;
    hero.face = mx !== 0 ? Math.sign(mx) : hero.face;
    hero.walkPhase += dt * (keys['shift'] ? 13 : 9);
  }

  const here = regionAt(hero.x, hero.y).name;
  if (here !== regionName) {
    regionName = here;
    regionBannerT = 2.6;
  }

  if (mouse.down) swingSword(camera());

  for (const m of monsters) updateMonster(m, hero, dt, hurtHero);
  if (guardian.awake) updateMonster(guardian, hero, dt, hurtHero);

  for (const shard of SHARDS) {
    if (!shard.taken && Math.hypot(hero.x - shard.x, hero.y - shard.y) < 44) {
      shard.taken = true;
      hero.shards++;
      burst(shard.x, shard.y, '#ffd95e', 42, 210);
      floater(hero.x, hero.y - 64, 'CLOUD SHARD ' + hero.shards + ' / 5', '#ffd95e');
      gainXp(40);
      if (hero.shards >= 5) {
        guardian.awake = true;
        say('All five shards! The Cloud Guardian wakes at the altar — go north!');
      } else {
        say('Shard of ' + shard.region + ' claimed! ' + (5 - hero.shards) + ' to go.');
      }
    }
  }

  for (const p of PICKUPS) {
    if (p.taken) continue;
    if (Math.hypot(hero.x - p.x, hero.y - p.y) > 34) continue;
    p.taken = true;
    if (p.kind === 'coin') {
      hero.coins += 10;
      floater(p.x, p.y - 26, '+10 coins', '#ffd95e');
      burst(p.x, p.y, '#ffd95e', 10, 100);
    } else if (p.kind === 'herb') {
      const healed = Math.min(Math.round(30 * difficulty.heal), hero.maxHp - hero.hp);
      hero.hp += healed;
      floater(p.x, p.y - 26, '+' + healed + ' HP', '#a8e6a1');
      burst(p.x, p.y, '#6fbf73', 12, 100);
    } else {
      hero.potions++;
      floater(p.x, p.y - 26, '+1 potion (Q)', '#ff9aa8');
      burst(p.x, p.y, '#e86a8e', 12, 100);
    }
  }

  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  particles = particles.filter(p => p.life > 0);
  for (const f of floaters) { f.life -= dt; f.y -= 34 * dt; }
  floaters = floaters.filter(f => f.life > 0);
}

function nearestNpc() {
  let best = null, bestD = 92;
  for (const npc of NPCS) {
    const d = Math.hypot(hero.x - npc.x, hero.y - npc.y);
    if (d < bestD) { bestD = d; best = npc; }
  }
  return best;
}

function questText() {
  if (state === 'win') return 'Quest complete: the Cloud Bell rings again!';
  if (hero.shards >= 5) return 'Final quest: defeat the Cloud Guardian at the north altar!';
  const missing = SHARDS.filter(s => !s.taken).map(s => s.region);
  return 'Quest: Cloud Shards ' + hero.shards + ' / 5 — still hidden in ' + missing.join(', ');
}

function drawHud(t) {
  ctx.save();
  // Top-left hero panel.
  ctx.fillStyle = 'rgba(16,34,26,0.78)';
  roundRect(18, 16, 330, 118, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,94,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 21px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('Qingyun Hero  Lv ' + hero.level + '  ·  ' + difficulty.label, 36, 46);
  bar(36, 58, 294, 17, hero.hp / hero.maxHp, '#e84a4a', 'HP ' + Math.ceil(hero.hp) + ' / ' + hero.maxHp);
  bar(36, 82, 294, 13, hero.xp / hero.xpNext, '#5fb6c9', 'XP ' + hero.xp + ' / ' + hero.xpNext);
  ctx.font = '16px Georgia';
  ctx.fillStyle = '#ffd95e';
  ctx.fillText('◆ Shards ' + hero.shards + '/5', 36, 122);
  ctx.fillText('● Coins ' + hero.coins, 150, 122);
  ctx.fillStyle = '#ff9aa8';
  ctx.fillText('Potions ' + hero.potions + ' (Q)', 248, 122);

  // Quest banner across the top.
  ctx.fillStyle = 'rgba(16,34,26,0.78)';
  roundRect(368, 16, 560, 44, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,94,0.65)'; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '17px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(questText(), 648, 44, 540);

  drawMinimap();
  drawClock();

  if (regionBannerT > 0) {
    ctx.globalAlpha = Math.min(1, regionBannerT);
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 44px Georgia'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 12;
    ctx.fillText(regionName, VIEW.w / 2, 132);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
  if (messageT > 0 && state === 'play') {
    ctx.fillStyle = 'rgba(16,34,26,0.82)';
    roundRect(VIEW.w / 2 - 360, VIEW.h - 86, 720, 46, 12); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.font = '19px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(message, VIEW.w / 2, VIEW.h - 56, 700);
  }
  const npc = state === 'play' ? nearestNpc() : null;
  if (npc) {
    ctx.fillStyle = 'rgba(16,34,26,0.85)';
    roundRect(VIEW.w / 2 - 170, VIEW.h - 142, 340, 40, 10); ctx.fill();
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 18px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('Press E to talk to ' + npc.name, VIEW.w / 2, VIEW.h - 116);
  }
  ctx.restore();
}

function bar(x, y, w, h, frac, color, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { roundRect(x + 2, y + 2, (w - 4) * Math.max(0.03, frac), h - 4, (h - 4) / 2); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h - 3.5);
  ctx.textAlign = 'left';
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawMinimap() {
  const mw = 216, mh = 156, x0 = VIEW.w - mw - 18, y0 = 16;
  ctx.fillStyle = 'rgba(16,34,26,0.8)';
  roundRect(x0 - 8, y0 - 8, mw + 16, mh + 34, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,94,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  for (const region of REGIONS) {
    ctx.fillStyle = region.ground;
    ctx.beginPath();
    ctx.ellipse(x0 + region.x * sx, y0 + region.y * sy, region.r * sx, region.r * sy, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#4a9db8';
  ctx.beginPath();
  ctx.ellipse(x0 + LAKE.x * sx, y0 + LAKE.y * sy, LAKE.rx * sx, LAKE.ry * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const shard of SHARDS) {
    if (shard.taken) continue;
    ctx.fillStyle = '#ffd95e';
    ctx.save();
    ctx.translate(x0 + shard.x * sx, y0 + shard.y * sy);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4.5, -4.5, 9, 9);
    ctx.restore();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x0 + hero.x * sx, y0 + hero.y * sy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e7d6b'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '14px Georgia'; ctx.textAlign = 'center';
  ctx.fillText(regionName, x0 + mw / 2, y0 + mh + 20);
}

function drawClock() {
  const sunA = dayT * Math.PI * 2 - Math.PI / 2;
  const cx = VIEW.w - 66, cy = 228;
  ctx.fillStyle = 'rgba(16,34,26,0.8)';
  ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,94,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  const isDay = dayT > 0.04 && dayT < 0.52;
  ctx.fillStyle = isDay ? '#ffd95e' : '#e8eef4';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(sunA) * 17, cy + Math.sin(sunA) * 17, isDay ? 8 : 6.5, 0, Math.PI * 2);
  ctx.fill();
  if (!isDay) {
    ctx.fillStyle = 'rgba(16,34,26,0.9)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(sunA) * 17 + 4, cy + Math.sin(sunA) * 17 - 2, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function nightAlpha() {
  // Smooth dusk and dawn around a four-minute day.
  if (dayT < 0.46) return 0;
  if (dayT < 0.58) return (dayT - 0.46) / 0.12 * 0.42;
  if (dayT < 0.92) return 0.42;
  return (1 - dayT) / 0.08 * 0.42;
}

function draw(t) {
  const cam = camera();
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, VIEW);
  drawPaths(ctx);
  drawLake(ctx, t);
  drawAltar(ctx, t, hero.shards);
  for (const house of HOUSES) drawHouse(ctx, house);
  for (const p of PICKUPS) drawPickup(ctx, p, t);
  for (const shard of SHARDS) drawShard(ctx, shard, t);

  // Y-sorted actors and scenery so the hero walks behind tall trees.
  const actors = [];
  for (const s of SOLIDS) if (s.kind !== 'house') actors.push({ y: s.y, draw: () => drawSolid(ctx, s, t) });
  for (const npc of NPCS) {
    actors.push({
      y: npc.y,
      draw: () => {
        drawPerson(ctx, npc.x, npc.y, npc.color, npc.hat, 1, 0, 1.05);
        ctx.fillStyle = 'rgba(16,34,26,0.75)';
        const w = ctx.measureText(npc.name).width + 34;
        ctx.font = 'bold 15px Georgia';
        roundRect(npc.x - 52, npc.y - 78, 104, 24, 8); ctx.fill();
        ctx.fillStyle = '#fff6dd'; ctx.textAlign = 'center';
        ctx.fillText(npc.name, npc.x, npc.y - 61);
        ctx.fillStyle = '#ffd95e';
        ctx.font = 'bold 17px Georgia';
        ctx.fillText('!', npc.x, npc.y - 86 + Math.sin(t * 3) * 3);
      },
    });
  }
  for (const m of monsters) if (m.alive) actors.push({ y: m.y, draw: () => drawMonster(ctx, m, t) });
  if (guardian.alive) actors.push({ y: guardian.y, draw: () => drawMonster(ctx, guardian, t) });
  actors.push({ y: hero.y, draw: () => drawHero(ctx, hero, aimAngle(cam), t) });
  actors.sort((a, b) => a.y - b.y);
  for (const actor of actors) {
    if (actor.y < cam.y - 160 || actor.y > cam.y + VIEW.h + 160) continue;
    actor.draw();
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.8));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'center';
  for (const f of floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  const night = nightAlpha();
  if (night > 0) {
    ctx.fillStyle = 'rgba(18,26,64,' + night + ')';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    // Warm light pools around the hero and village lanterns at night.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(hero.x - cam.x, hero.y - cam.y, 20,
      hero.x - cam.x, hero.y - cam.y, 240);
    glow.addColorStop(0, 'rgba(255,190,90,0.30)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.restore();
  }

  drawHud(t);
  if (state === 'talk' && talkNpc) drawTalk();
  if (state === 'pause') drawPause();
  if (state === 'title') drawTitle(t);
  if (state === 'win') drawEnd(true);
  if (state === 'dead') drawEnd(false);
}

function drawTalk() {
  ctx.fillStyle = 'rgba(16,34,26,0.92)';
  roundRect(190, VIEW.h - 196, 900, 150, 16); ctx.fill();
  ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#ffd95e';
  ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'left';
  ctx.fillText(talkNpc.name, 226, VIEW.h - 152);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '23px Georgia';
  ctx.fillText(talkNpc.lines[talkIndex], 226, VIEW.h - 108, 830);
  ctx.font = '16px Georgia';
  ctx.fillStyle = '#b9d6c4';
  ctx.fillText('Press E / click for more · Esc to leave', 226, VIEW.h - 66);
}

function drawPause() {
  ctx.fillStyle = 'rgba(10,26,20,0.62)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd95e';
  ctx.font = 'bold 64px Georgia';
  ctx.fillText('⏸ Paused', VIEW.w / 2, 330);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '24px Georgia';
  ctx.fillText(questText(), VIEW.w / 2, 392, 900);
  ctx.font = '21px Georgia';
  ctx.fillStyle = '#b9d6c4';
  ctx.fillText('WASD walk · Shift run · Space dash · Mouse swing · E talk · Q potion', VIEW.w / 2, 448);
  ctx.fillText('Press P or click to keep exploring', VIEW.w / 2, 496);
}

function drawTitle(t) {
  ctx.fillStyle = 'rgba(10,26,20,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd95e';
  ctx.font = 'bold 96px Georgia';
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 18;
  ctx.fillText('QINGYUN', VIEW.w / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6dd';
  ctx.font = '27px Georgia';
  ctx.fillText('An open-world quest across five regions', VIEW.w / 2, 264);
  ctx.font = '21px Georgia';
  const lines = [
    'Explore Bamboo Grove, Mirror Lake, Ember Dunes, Snowcap Peak and the Cloud Altar.',
    'Recover the 5 Cloud Shards, grow stronger, then face the Cloud Guardian.',
    '',
    'WASD / Arrows — walk        Shift — run        Space — dash',
    'Mouse — aim, click / hold — swing sword        E — talk        Q — potion        P — pause',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.w / 2, 336 + i * 36));
  // Difficulty picker: three cards, the chosen one ringed in gold.
  DIFFICULTIES.forEach((diff, i) => {
    const bx = VIEW.w / 2 + (i - 1) * 300;
    const chosen = diff === difficulty;
    ctx.fillStyle = chosen ? 'rgba(46,125,107,0.95)' : 'rgba(16,34,26,0.82)';
    roundRect(bx - 138, 512, 276, 92, 16); ctx.fill();
    ctx.strokeStyle = chosen ? '#ffd95e' : 'rgba(255,246,221,0.4)';
    ctx.lineWidth = chosen ? 4 : 2; ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.font = 'bold 27px Georgia';
    ctx.fillText(diff.label, bx, 552);
    ctx.font = '15px Georgia';
    ctx.fillStyle = '#d9e8dc';
    ctx.fillText(diff.blurb, bx, 582, 260);
    ctx.fillStyle = '#ffd95e';
    ctx.font = 'bold 15px Georgia';
    ctx.fillText('key ' + (i + 1), bx, 632);
  });
  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save();
  ctx.translate(VIEW.w / 2, 692);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#2e7d6b';
  roundRect(-190, -34, 380, 68, 18); ctx.fill();
  ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 29px Georgia';
  ctx.fillText('▶  Start Exploring', 0, 10);
  ctx.restore();
}

function drawEnd(won) {
  ctx.fillStyle = won ? 'rgba(46,90,40,0.45)' : 'rgba(40,14,18,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd95e' : '#ff9aa8';
  ctx.font = 'bold 72px Georgia';
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 16;
  ctx.fillText(won ? '🔔 The Bell Rings Again!' : 'The clouds close over you…', VIEW.w / 2, 300);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6dd';
  ctx.font = '25px Georgia';
  const mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
  ctx.fillText('Level ' + hero.level + ' · Shards ' + hero.shards + '/5 · Monsters defeated ' + kills +
    ' · Coins ' + hero.coins + ' · Time ' + mins + ':' + String(secs).padStart(2, '0'),
    VIEW.w / 2, 366);
  ctx.font = '22px Georgia';
  ctx.fillText(won ? 'Qingyun is at peace. Thank you for exploring!' :
    'Elder Mei drags you back to the village. Try again, hero.', VIEW.w / 2, 414);
  ctx.fillStyle = '#2e7d6b';
  roundRect(VIEW.w / 2 - 170, 472, 340, 68, 16); ctx.fill();
  ctx.strokeStyle = '#ffd95e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = 'bold 27px Georgia';
  ctx.fillText(won ? '▶  Play Again' : '▶  Wake Up & Retry', VIEW.w / 2, 516);
}

// Staged scenes for the entry screenshots (?shot=village|lake|talk|boss):
// real game state, arranged so each frame shows a different part of the
// open world — village and quest HUD, lake combat, NPC dialogue, the boss.
function stageScene(scene) {
  difficulty = DIFFICULTIES[1];
  resetGame();
  state = 'play';
  dayT = 0.30;
  if (scene === 'village') {
    hero.level = 3; hero.shards = 2; hero.coins = 86;
    hero.x = 1800; hero.y = 1352;
    SHARDS[0].taken = true; SHARDS[3].taken = true;
    regionName = 'Qingyun Village'; regionBannerT = 2.6;
    say('Find the 5 Cloud Shards — one in each far region!');
  } else if (scene === 'lake') {
    hero.level = 4; hero.shards = 3; hero.coins = 142; hero.hp = 82;
    hero.x = 3010; hero.y = 452; hero.swing = 0.14;
    mouse.x = 900; mouse.y = 330;
    SHARDS[0].taken = true; SHARDS[2].taken = true; SHARDS[3].taken = true;
    regionName = 'Mirror Lake'; regionBannerT = 2.6;
    burst(hero.x + 70, hero.y - 20, '#5fb6c9', 16, 150);
    floater(hero.x + 74, hero.y - 66, '27', '#ffe9a8');
    say('The Mirror Lake shard is near — lake sprites guard it!');
  } else if (scene === 'talk') {
    hero.level = 2; hero.shards = 1;
    hero.x = 1748; hero.y = 1246; hero.face = -1;
    SHARDS[0].taken = true;
    regionName = 'Qingyun Village';
    talkNpc = NPCS[0]; talkIndex = 1; state = 'talk';
  } else if (scene === 'boss') {
    hero.level = 7; hero.shards = 5; hero.coins = 310;
    hero.maxHp = 148; hero.hp = 118;
    hero.x = 1800; hero.y = 520; hero.swing = 0.16;
    mouse.x = 640; mouse.y = 250;
    for (const shard of SHARDS) shard.taken = true;
    guardian.awake = true; guardian.hp = 196;
    regionName = 'Cloud Altar'; regionBannerT = 2.6;
    burst(guardian.x, guardian.y - 30, '#ffd95e', 26, 190);
    floater(guardian.x, guardian.y - 96, '41', '#ffe9a8');
    say('Final quest: defeat the Cloud Guardian!');
  }
}
const shotScene = new URLSearchParams(window.location.search).get('shot');
if (shotScene) stageScene(shotScene);

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state === 'play') update(dt);
  else {
    // Keep the world breathing behind title and end screens.
    dayT = (dayT + dt / 240) % 1;
    hero.walkPhase += dt * 2;
  }
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys[key] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (state === 'title' && ['1', '2', '3'].includes(key)) {
    difficulty = DIFFICULTIES[Number(key) - 1];
    return;
  }
  if (state === 'title' && (key === 'enter' || key === ' ')) { resetGame(); state = 'play'; return; }
  if ((state === 'win' || state === 'dead') && key === 'enter') { resetGame(); state = 'play'; return; }
  if (state === 'play' && key === 'e') {
    const npc = nearestNpc();
    if (npc) { talkNpc = npc; talkIndex = 0; state = 'talk'; }
  } else if (state === 'talk') {
    if (key === 'escape') state = 'play';
    else if (key === 'e' || key === 'enter' || key === ' ') {
      talkIndex++;
      if (talkIndex >= talkNpc.lines.length) state = 'play';
    }
  }
  if (state === 'play' && key === 'q' && hero.potions > 0 && hero.hp < hero.maxHp) {
    hero.potions--;
    const healed = Math.min(Math.round(55 * difficulty.heal), hero.maxHp - hero.hp);
    hero.hp += healed;
    floater(hero.x, hero.y - 52, '+' + healed + ' HP', '#a8e6a1');
    burst(hero.x, hero.y - 14, '#e86a8e', 16, 110);
  }
  if (key === 'r' && state === 'play') { resetGame(); }
  if (key === 'p' && state === 'play') state = 'pause';
  else if (key === 'p' && state === 'pause') state = 'play';
});
window.addEventListener('keyup', (event) => { keys[event.key.toLowerCase()] = false; });

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW.w;
  mouse.y = (event.clientY - rect.top) / rect.height * VIEW.h;
}
canvas.addEventListener('mousemove', canvasPos);
canvas.addEventListener('mousedown', (event) => {
  canvasPos(event);
  mouse.down = true;
  if (state === 'title' && mouse.y >= 512 && mouse.y <= 604) {
    // Clicking a difficulty card picks it without starting the quest.
    const idx = Math.round((mouse.x - VIEW.w / 2) / 300) + 1;
    if (idx >= 0 && idx <= 2 && Math.abs(mouse.x - (VIEW.w / 2 + (idx - 1) * 300)) <= 138) {
      difficulty = DIFFICULTIES[idx];
      mouse.down = false;
      return;
    }
  }
  if (state === 'title' || state === 'win' || state === 'dead') {
    resetGame();
    state = 'play';
    mouse.down = false;
  } else if (state === 'talk') {
    talkIndex++;
    if (talkIndex >= talkNpc.lines.length) state = 'play';
    mouse.down = false;
  } else if (state === 'pause') {
    state = 'play';
    mouse.down = false;
  }
});
window.addEventListener('mouseup', () => { mouse.down = false; });
