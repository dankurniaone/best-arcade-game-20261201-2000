// Rendering: everything the player sees. The canvas is drawn at a fixed
// 1280x720 logical size and scaled to the window, so screenshots and play
// always frame the same garden.
import { VIEW_W, VIEW_H, FLARE_RADIUS, FLARE_COOLDOWN } from './config.js';

const NIGHT_TOP = '#0b1026';
const NIGHT_MID = '#131c3a';
const NIGHT_BOT = '#070b16';
const GOLD = '#ffd166';
const HOT = '#ff6b35';
const LEAF = '#1d3a2a';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function drawGarden(ctx, state, time) {
  // Sky gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, NIGHT_TOP);
  sky.addColorStop(0.55, NIGHT_MID);
  sky.addColorStop(1, NIGHT_BOT);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Stars, fixed by index so they never twinkle out of sync.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % VIEW_W;
    const y = (i * 97.7) % 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.8 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  // Moon.
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.arc(1120, 90, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2d3a8';
  ctx.beginPath();
  ctx.arc(1108, 80, 9, 0, Math.PI * 2);
  ctx.arc(1132, 102, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Distant tree line.
  ctx.fillStyle = '#0d1526';
  ctx.beginPath();
  ctx.moveTo(0, VIEW_H);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const h = 90 + 50 * Math.abs(Math.sin(x * 0.021 + 1.3));
    ctx.lineTo(x, VIEW_H - 130 - h * 0.4);
  }
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.closePath();
  ctx.fill();

  // Grass at the bottom.
  ctx.fillStyle = LEAF;
  ctx.fillRect(0, VIEW_H - 46, VIEW_W, 46);
  ctx.fillStyle = '#26503a';
  for (let x = 0; x < VIEW_W; x += 26) {
    const sway = Math.sin(time * 1.1 + x * 0.05) * 4;
    ctx.beginPath();
    ctx.moveTo(x, VIEW_H - 46);
    ctx.quadraticCurveTo(x + 6 + sway, VIEW_H - 78, x + 12 + sway, VIEW_H - 46);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGlow(ctx, x, y, radius, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpore(ctx, spore, time) {
  const bobY = Math.sin(time * 2 + spore.bob) * 4;
  const y = spore.y + bobY;
  const color = spore.hot ? HOT : GOLD;
  drawGlow(ctx, spore.x, y, spore.hot ? 34 : 24, color, spore.hot ? 0.85 : 0.55);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(spore.x, y, spore.hot ? 9 : 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath();
  ctx.arc(spore.x - 2, y - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  if (spore.hot) {
    ctx.save();
    ctx.strokeStyle = HOT;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 6);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(spore.x, y, 14 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawMoth(ctx, moth, time) {
  const flap = Math.sin(moth.wingPhase) * 0.9;
  drawGlow(ctx, moth.x, moth.y, 90, '#ffdf8a', 0.5);
  if (moth.flareFlash > 0) {
    drawGlow(ctx, moth.x, moth.y, FLARE_RADIUS * (0.6 + moth.flareFlash), '#fff3c4', 0.55);
  }
  ctx.save();
  ctx.translate(moth.x, moth.y);
  ctx.rotate(moth.face + Math.PI / 2);
  // Wings.
  ctx.fillStyle = '#f6c453';
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.ellipse(-13, -6, 15, 9 + flap * 6, -0.7 - flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(13, -6, 15, 9 + flap * 6, 0.7 + flap * 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Wing spots.
  ctx.fillStyle = '#7a4a12';
  ctx.beginPath();
  ctx.ellipse(-14, -8, 4, 4, 0, 0, Math.PI * 2);
  ctx.ellipse(14, -8, 4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Body and lantern.
  ctx.fillStyle = '#3a2a12';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a3';
  ctx.beginPath();
  ctx.arc(0, 10, 5, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = '#f6c453';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-3, -12);
  ctx.quadraticCurveTo(-9, -22, -13, -24);
  ctx.moveTo(3, -12);
  ctx.quadraticCurveTo(9, -22, 13, -24);
  ctx.stroke();
  ctx.restore();
  // Blink while invulnerable after a hit.
  if (moth.invuln > 0 && Math.floor(time * 12) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(moth.x, moth.y, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBat(ctx, bat, time) {
  const flap = Math.sin(time * 14 + bat.wingPhase) * 0.8;
  ctx.save();
  ctx.translate(bat.x, bat.y);
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.ellipse(-16, 0, 16, 6 + flap * 5, -0.5 - flap * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16, 0, 16, 6 + flap * 5, 0.5 + flap * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3b2b52';
  ctx.beginPath();
  ctx.ellipse(0, 0, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears and eyes.
  ctx.fillStyle = '#3b2b52';
  ctx.beginPath();
  ctx.moveTo(-8, -10);
  ctx.lineTo(-5, -20);
  ctx.lineTo(-2, -10);
  ctx.moveTo(8, -10);
  ctx.lineTo(5, -20);
  ctx.lineTo(2, -10);
  ctx.fill();
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-4, -3, 2.4, 0, Math.PI * 2);
  ctx.arc(4, -3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawSpider(ctx, spider, time) {
  // Thread from the top of the garden down to the spider.
  ctx.save();
  ctx.strokeStyle = 'rgba(220,220,220,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(spider.x, 0);
  ctx.lineTo(spider.x + Math.sin(time + spider.sway) * 8, spider.y);
  ctx.stroke();
  ctx.translate(spider.x + Math.sin(time + spider.sway) * 8, spider.y);
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(0, 0, spider.radius, 0, Math.PI * 2);
  ctx.fill();
  // Legs.
  ctx.strokeStyle = '#1c1c22';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI - 0.4;
    ctx.beginPath();
    ctx.moveTo(-6, -4 + i * 3);
    ctx.lineTo(-18, -10 + i * 7);
    ctx.moveTo(6, -4 + i * 3);
    ctx.lineTo(18, -10 + i * 7);
    ctx.stroke();
  }
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-4, -3, 2, 0, Math.PI * 2);
  ctx.arc(4, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWasp(ctx, wasp, time) {
  ctx.save();
  ctx.translate(wasp.x, wasp.y);
  // Telegraph: a thin aim line while it lines up its dash.
  if (wasp.state === 'aim') {
    ctx.strokeStyle = `rgba(255, 80, 80, ${0.25 + 0.2 * Math.sin(time * 10)})`;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wasp.dashX * 220, wasp.dashY * 220);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const angle = Math.atan2(wasp.vy, wasp.vx);
  ctx.rotate(Number.isFinite(angle) ? angle : 0);
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#191919';
  ctx.fillRect(-4, -8, 4, 16);
  ctx.fillRect(4, -8, 3, 16);
  ctx.fillStyle = '#191919';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-20, -3);
  ctx.lineTo(-20, 3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(4, -9, 7, 4, -0.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawHeron(ctx, heron, time) {
  const flap = Math.sin(time * 5) * 0.35;
  ctx.save();
  ctx.translate(heron.x, heron.y);
  drawGlow(ctx, 0, 0, 130, '#7fa8ff', 0.3);
  ctx.fillStyle = '#55689a';
  // Wings, lighter than the night so the bird reads at a glance.
  ctx.beginPath();
  ctx.ellipse(-52, -6, 52, 15 + flap * 10, -0.35 - flap * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(52, -6, 52, 15 - flap * 10, 0.35 + flap * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Body, neck, beak.
  ctx.fillStyle = '#4a5f8f';
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b7fae';
  ctx.beginPath();
  ctx.ellipse(0, 8, 22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d74a8';
  ctx.beginPath();
  ctx.ellipse(26, -14, 12, 16, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.beginPath();
  ctx.moveTo(34, -24);
  ctx.lineTo(62, -18);
  ctx.lineTo(34, -12);
  ctx.closePath();
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(28, -20, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Health bar above the heron.
  const w = 110;
  const x = heron.x - w / 2;
  const y = heron.y - heron.radius - 26;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#ff4d4d';
  ctx.fillRect(x, y, w * (heron.hp / heron.maxHp), 8);
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = lit ? '#ffd166' : '#3a3a3a';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lit ? '#fff3c4' : '#555';
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = lit ? '#ffd166' : '#444';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(0, -13);
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, state) {
  // Score, top centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(VIEW_W / 2 - 150, 8, 300, 56);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW_W / 2, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 56);
  // Combo under the score.
  if (state.combo > 1) {
    const frac = clamp(state.comboTimer / 3, 0, 1);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, VIEW_W / 2, 84);
    ctx.fillStyle = 'rgba(255,209,102,0.35)';
    ctx.fillRect(VIEW_W / 2 - 60, 92, 120, 5);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(VIEW_W / 2 - 60, 92, 120 * frac, 5);
  }
  ctx.restore();

  // Lives, top left.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(16, 8, 150, 40);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('LANTERNS', 26, 24);
  for (let i = 0; i < 3; i++) {
    drawLanternIcon(ctx, 34 + i * 26, 36, i < state.lives);
  }
  ctx.restore();

  // Wave, top right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(VIEW_W - 166, 8, 150, 40);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW_W - 26, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(String(state.wave), VIEW_W - 26, 44);
  ctx.restore();

  // Flare cooldown, bottom left: label on top, charge bar underneath it.
  const ready = state.moth.flareCooldown <= 0;
  const frac = ready ? 1 : 1 - state.moth.flareCooldown / FLARE_COOLDOWN;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(16, VIEW_H - 52, 190, 36);
  ctx.fillStyle = ready ? '#ffe9a3' : '#8fa3d9';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ready ? 'FLARE READY' : 'FLARE CHARGING', 26, VIEW_H - 32);
  ctx.fillStyle = ready ? '#ffd166' : '#55648f';
  ctx.fillRect(26, VIEW_H - 26, 170 * frac, 6);
  ctx.restore();

  // Best score, bottom right.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW_W - 26, VIEW_H - 25);
  ctx.restore();

  // Wave banner in the middle of the screen.
  if (state.waveBannerTimer > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(state.waveBannerTimer, 0, 1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(state.waveBanner, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(state.waveSub || '', VIEW_W / 2, VIEW_H / 2 - 8);
    ctx.restore();
  }
}

export function drawTitle(ctx, state, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  // Title.
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('LANTERN MOTH', VIEW_W / 2, 240);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('a night-garden arcade game', VIEW_W / 2, 282);
  // How to play, in three short lines.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('WASD or mouse to fly  ·  eat ember spores  ·  dodge the dark', VIEW_W / 2, 350);
  ctx.fillStyle = '#ffd166';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('SPACE flares your lantern: stuns bats, hurts the Heron', VIEW_W / 2, 384);
  ctx.fillStyle = '#ff9d6b';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Spores near an enemy glow hot and pay TRIPLE', VIEW_W / 2, 414);
  // Start prompt, pulsing.
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(time * 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO FLY', VIEW_W / 2, 490);
  ctx.globalAlpha = 1;
  if (state.best > 0) {
    ctx.fillStyle = '#8fa3d9';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW_W / 2, 530);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('3 lanterns  ·  waves that keep coming  ·  the Heron visits every 5th wave', VIEW_W / 2, 640);
  ctx.restore();
}

export function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('THE LIGHT GOES OUT', VIEW_W / 2, 210);
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW_W / 2, 348);
  // Stats.
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '20px system-ui, sans-serif';
  const s = state.stats;
  ctx.fillText(`Waves survived: ${state.wave}    Spores eaten: ${s.sporesEaten}    Best combo: x${s.bestCombo}`, VIEW_W / 2, 410);
  ctx.fillText(`Hot spores: ${s.hotEaten}    Flares fired: ${s.flares}    Herons felled: ${s.heronsFelled}`, VIEW_W / 2, 444);
  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('NEW BEST', VIEW_W / 2, 492);
  } else {
    ctx.fillStyle = '#8fa3d9';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(`BEST ${String(state.best).padStart(6, '0')}`, VIEW_W / 2, 492);
  }
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.time * 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_W / 2, 560);
  ctx.restore();
}

// One frame: garden, entities, HUD, and whichever screen is showing.
export function drawGame(ctx, state) {
  const time = state.time;
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 8;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawGarden(ctx, state, time);
  for (const spore of state.spores) drawSpore(ctx, spore, time);
  for (const e of state.enemies) {
    if (e.kind === 'bat') drawBat(ctx, e, time);
    if (e.kind === 'spider') drawSpider(ctx, e, time);
    if (e.kind === 'wasp') drawWasp(ctx, e, time);
  }
  if (state.heron) drawHeron(ctx, state.heron, time);
  drawParticles(ctx, state.particles);
  if (state.screen !== 'over') drawMoth(ctx, state.moth, time);
  drawHud(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state, time);
  if (state.screen === 'over') drawGameOver(ctx, state);
  ctx.restore();
}
