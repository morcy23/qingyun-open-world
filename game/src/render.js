// Qingyun rendering: painted regions, lake, village, creatures,
// day-night light, HUD with quest tracker and minimap, title/end screens.
'use strict';

function drawGround(ctx, cam, view) {
  ctx.fillStyle = '#6f9c57';
  ctx.fillRect(cam.x, cam.y, view.w, view.h);
  for (const region of REGIONS) {
    const grad = ctx.createRadialGradient(region.x, region.y, region.r * 0.15,
      region.x, region.y, region.r);
    grad.addColorStop(0, region.ground);
    grad.addColorStop(1, 'rgba(111,156,87,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(region.x, region.y, region.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Speckled texture, fixed to the world so it never swims.
  const rand = seededRandom(777);
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 900; i++) {
    const x = rand() * WORLD.w, y = rand() * WORLD.h;
    if (x < cam.x - 20 || y < cam.y - 20 || x > cam.x + view.w + 20 || y > cam.y + view.h + 20) continue;
    ctx.fillStyle = regionAt(x, y).fleck;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + rand() * 26, 6 + rand() * 10, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPaths(ctx) {
  ctx.strokeStyle = 'rgba(214,192,150,0.75)';
  ctx.lineCap = 'round';
  for (const path of PATHS) {
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(path[0][0], path[0][1]);
    for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(196,170,128,0.55)';
    ctx.lineWidth = 26;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(214,192,150,0.75)';
  }
}

function drawLake(ctx, t) {
  const grad = ctx.createRadialGradient(LAKE.x - 120, LAKE.y - 70, 60, LAKE.x, LAKE.y, LAKE.rx);
  grad.addColorStop(0, '#7fc7d9');
  grad.addColorStop(0.75, '#4a9db8');
  grad.addColorStop(1, '#357d99');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,230,200,0.8)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const y = LAKE.y - 150 + i * 48;
    const wob = Math.sin(t * 1.4 + i * 1.7) * 22;
    ctx.beginPath();
    ctx.moveTo(LAKE.x - 260 + wob, y);
    ctx.quadraticCurveTo(LAKE.x, y - 14, LAKE.x + 260 - wob, y);
    ctx.stroke();
  }
}

function drawAltar(ctx, t, shards) {
  const x = 1800, y = 330;
  ctx.fillStyle = '#cfc7b4';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 150, 44, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e6dfcd';
  ctx.beginPath(); ctx.ellipse(x, y + 12, 112, 34, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const px = x + Math.cos(a) * 92, py = y + Math.sin(a) * 30;
    ctx.fillStyle = '#b8ae96';
    ctx.fillRect(px - 9, py - 74, 18, 74);
    ctx.fillStyle = i < shards ? '#ffd95e' : '#8f8672';
    ctx.beginPath(); ctx.arc(px, py - 84, 10, 0, Math.PI * 2); ctx.fill();
    if (i < shards) {
      ctx.fillStyle = 'rgba(255,217,94,' + (0.25 + 0.15 * Math.sin(t * 3 + i)) + ')';
      ctx.beginPath(); ctx.arc(px, py - 84, 22, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = '#a6492f';
  ctx.beginPath();
  ctx.moveTo(x - 58, y - 96); ctx.lineTo(x, y - 140); ctx.lineTo(x + 58, y - 96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f7c948';
  ctx.beginPath(); ctx.arc(x, y - 78, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98f1b';
  ctx.fillRect(x - 3, y - 64, 6, 12);
}

function drawHouse(ctx, house) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(house.x + house.w / 2, house.y + house.h + 8, house.w * 0.58, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = house.wall;
  ctx.fillRect(house.x, house.y + 26, house.w, house.h - 26);
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(house.x - 16, house.y + 34);
  ctx.lineTo(house.x + house.w / 2, house.y - 34);
  ctx.lineTo(house.x + house.w + 16, house.y + 34);
  ctx.quadraticCurveTo(house.x + house.w / 2, house.y + 12, house.x - 16, house.y + 34);
  ctx.fill();
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(house.x + house.w / 2 - 15, house.y + house.h - 52, 30, 52);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(house.x + 18, house.y + 52, 26, 26);
  ctx.fillRect(house.x + house.w - 44, house.y + 52, 26, 26);
  ctx.strokeStyle = '#5d4028'; ctx.lineWidth = 3;
  ctx.strokeRect(house.x + 18, house.y + 52, 26, 26);
  ctx.strokeRect(house.x + house.w - 44, house.y + 52, 26, 26);
}

function drawSolid(ctx, s, t) {
  if (s.kind === 'house') return; // houses draw from HOUSES
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.ellipse(s.x, s.y + s.r * 0.72, s.r * 0.95, s.r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (s.kind === 'tree') {
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(s.x - 5, s.y - 6, 10, 26);
    ctx.fillStyle = '#3e7d44';
    ctx.beginPath(); ctx.arc(s.x, s.y - s.r * 0.7, s.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4c9455';
    ctx.beginPath(); ctx.arc(s.x - s.r * 0.35, s.y - s.r, s.r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e86a5e';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.9 + s.x * 0.01;
      ctx.beginPath();
      ctx.arc(s.x + Math.cos(a) * s.r * 0.6, s.y - s.r * 0.7 + Math.sin(a) * s.r * 0.5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'pine') {
    ctx.fillStyle = '#5d4028';
    ctx.fillRect(s.x - 4, s.y - 4, 8, 20);
    for (let i = 0; i < 3; i++) {
      const w = s.r * (1.15 - i * 0.28), top = s.y - s.r * 0.5 - i * s.r * 0.62;
      ctx.fillStyle = i === 2 ? '#eef4f0' : '#2f6b4f';
      ctx.beginPath();
      ctx.moveTo(s.x - w, top + s.r * 0.7);
      ctx.lineTo(s.x, top - s.r * 0.55);
      ctx.lineTo(s.x + w, top + s.r * 0.7);
      ctx.closePath(); ctx.fill();
    }
  } else if (s.kind === 'bamboo') {
    for (let i = -1; i <= 1; i++) {
      const sway = Math.sin(t * 1.6 + s.x * 0.02 + i) * 3;
      ctx.strokeStyle = i === 0 ? '#4c9455' : '#3e7d44';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(s.x + i * 10, s.y + 14);
      ctx.quadraticCurveTo(s.x + i * 10 + sway, s.y - 40, s.x + i * 12 + sway * 1.6, s.y - 86);
      ctx.stroke();
      ctx.fillStyle = '#6fbf73';
      ctx.beginPath();
      ctx.ellipse(s.x + i * 12 + sway * 1.6 + 12, s.y - 84, 16, 6, 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (s.kind === 'cactus') {
    ctx.fillStyle = '#4c9455';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 22, 11, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x - 17, s.y - 26, 7, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x + 17, s.y - 34, 7, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e86a8e';
    ctx.beginPath(); ctx.arc(s.x, s.y - 54, 6, 0, Math.PI * 2); ctx.fill();
  } else if (s.kind === 'well') {
    ctx.fillStyle = '#9a9282';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 36, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a5a6b';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 3, 26, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(s.x - 34, s.y - 52, 7, 52);
    ctx.fillRect(s.x + 27, s.y - 52, 7, 52);
    ctx.fillStyle = '#a6492f';
    ctx.beginPath();
    ctx.moveTo(s.x - 46, s.y - 48); ctx.lineTo(s.x, s.y - 78); ctx.lineTo(s.x + 46, s.y - 48);
    ctx.closePath(); ctx.fill();
  } else { // rock
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(s.x - s.r, s.y + s.r * 0.5);
    ctx.lineTo(s.x - s.r * 0.4, s.y - s.r * 0.8);
    ctx.lineTo(s.x + s.r * 0.5, s.y - s.r * 0.55);
    ctx.lineTo(s.x + s.r, s.y + s.r * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(s.x - s.r * 0.4, s.y - s.r * 0.8);
    ctx.lineTo(s.x + s.r * 0.5, s.y - s.r * 0.55);
    ctx.lineTo(s.x, s.y);
    ctx.closePath(); ctx.fill();
  }
}

function drawPerson(ctx, x, y, color, hat, face, walkPhase, scale) {
  const bob = Math.abs(Math.sin(walkPhase)) * 3;
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale((face || 1) * (scale || 1), scale || 1);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 20 + bob, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a3a4a';
  const step = Math.sin(walkPhase) * 7;
  ctx.fillRect(-9 + step * 0.4, 6, 7, 15);
  ctx.fillRect(3 - step * 0.4, 6, 7, 15);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-13, 10); ctx.lineTo(-10, -16); ctx.lineTo(10, -16); ctx.lineTo(13, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c99a';
  ctx.beginPath(); ctx.arc(0, -24, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(0, -31, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -33, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(4, -24, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHero(ctx, hero, aimAngle, t) {
  drawPerson(ctx, hero.x, hero.y, '#2e7d6b', '#d9b878', hero.face, hero.walkPhase, 1.12);
  // Sword follows the mouse; a swing sweeps a bright arc.
  const swinging = hero.swing > 0;
  const angle = swinging ? aimAngle - 1.1 + (0.22 - hero.swing) * 9 : aimAngle;
  const hx = hero.x + Math.cos(angle) * 16, hy = hero.y - 8 + Math.sin(angle) * 16;
  if (swinging) {
    ctx.strokeStyle = 'rgba(255,240,180,0.55)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y - 8, 52, aimAngle - 1.1, angle);
    ctx.stroke();
  }
  ctx.strokeStyle = '#dfe6ea';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(angle) * 34, hy + Math.sin(angle) * 34);
  ctx.stroke();
  ctx.strokeStyle = '#8c6a2e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hx - Math.cos(angle) * 8, hy - Math.sin(angle) * 8);
  ctx.lineTo(hx, hy);
  ctx.stroke();
  if (hero.hurtCd > 0.35) {
    ctx.strokeStyle = 'rgba(232,80,70,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(hero.x, hero.y - 10, 26 + Math.sin(t * 20) * 2, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawMonster(ctx, m, t) {
  if (!m.alive) return;
  const base = MONSTER_KINDS[m.kind];
  const squash = 1 + Math.sin(m.phase) * 0.08;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, m.r * 0.8, m.r * 0.95, m.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(squash, 2 - squash > 1.2 ? 1 : 1 / squash);
  ctx.fillStyle = m.flash > 0.4 ? '#ffffff' : base.color;
  if (m.kind === 'guardian') {
    ctx.beginPath(); ctx.ellipse(0, -8, 34, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.arc(0, -52, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a6492f';
    ctx.fillRect(-22, -84, 44, 12);
    ctx.fillStyle = '#2b2b2b';
    ctx.beginPath(); ctx.arc(-11, -16, 4, 0, Math.PI * 2); ctx.arc(11, -16, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8c6a2e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(58, -46); ctx.stroke();
  } else if (m.kind === 'wolf') {
    ctx.beginPath(); ctx.ellipse(0, -4, 24, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, -14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -22); ctx.lineTo(18, -34); ctx.lineTo(24, -22);
    ctx.moveTo(24, -22); ctx.lineTo(29, -33); ctx.lineTo(33, -20);
    ctx.fill();
    ctx.strokeStyle = base.color; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-22, -8); ctx.quadraticCurveTo(-38, -20, -34, -2); ctx.stroke();
    ctx.fillStyle = '#e84a4a';
    ctx.beginPath(); ctx.arc(26, -15, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (m.kind === 'wraith' || m.kind === 'sprite') {
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.arc(0, -14, m.r, Math.PI, 0);
    ctx.lineTo(m.r, 12);
    for (let i = 0; i < 4; i++) ctx.lineTo(m.r - (i + 0.5) * m.r / 2, 4 + (i % 2) * 8);
    ctx.lineTo(-m.r, 12);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#23404d';
    ctx.beginPath(); ctx.arc(-6, -16, 3, 0, Math.PI * 2); ctx.arc(6, -16, 3, 0, Math.PI * 2); ctx.fill();
  } else { // slime
    ctx.beginPath(); ctx.ellipse(0, -2, m.r + 3, m.r * 0.85, 0, Math.PI, 0);
    ctx.lineTo(m.r + 3, 8); ctx.lineTo(-m.r - 3, 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-6, -12, 6, 4, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#23402a';
    ctx.beginPath(); ctx.arc(-6, -6, 2.6, 0, Math.PI * 2); ctx.arc(6, -6, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (m.hp < m.maxHp) {
    const w = Math.max(38, m.r * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(m.x - w / 2, m.y - m.r - 26, w, 6);
    ctx.fillStyle = m.kind === 'guardian' ? '#f7c948' : '#e84a4a';
    ctx.fillRect(m.x - w / 2 + 1, m.y - m.r - 25, (w - 2) * Math.max(0, m.hp / m.maxHp), 4);
  }
}

function drawPickup(ctx, p, t) {
  if (p.taken) return;
  const bob = Math.sin(t * 2.6 + p.bob) * 4;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (p.kind === 'coin') {
    ctx.fillStyle = '#f7c948';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c98f1b'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#c98f1b';
    ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('Q', 0, 4);
  } else if (p.kind === 'herb') {
    ctx.strokeStyle = '#3e7d44'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(0, 8);
      ctx.quadraticCurveTo(i * 8, -4, i * 13, -14); ctx.stroke();
      ctx.fillStyle = '#6fbf73';
      ctx.beginPath(); ctx.ellipse(i * 13, -15, 8, 4.5, i * 0.7, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#e86a8e';
    ctx.beginPath(); ctx.arc(0, -16, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#c93b4a';
    ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-3.5, -15, 7, 9);
    ctx.fillStyle = '#8c6a2e'; ctx.fillRect(-4, -19, 8, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-4, -1, 3, 5, 0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawShard(ctx, shard, t) {
  if (shard.taken) return;
  const bob = Math.sin(t * 2 + shard.x * 0.01) * 7;
  ctx.save();
  ctx.translate(shard.x, shard.y + bob);
  ctx.fillStyle = 'rgba(255,217,94,' + (0.22 + 0.12 * Math.sin(t * 3)) + ')';
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd95e';
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(15, 0); ctx.lineTo(0, 30); ctx.lineTo(-15, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.moveTo(0, -30); ctx.lineTo(15, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // A light pillar so explorers can spot a shard from afar.
  ctx.fillStyle = 'rgba(255,230,150,0.13)';
  ctx.fillRect(shard.x - 7, shard.y - 240, 14, 240);
}
