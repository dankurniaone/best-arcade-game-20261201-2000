// Main loop and game state: screens, movement, collisions, waves, scoring.
// The state object is the one thing render.js draws and shots.js stages.
import {
  VIEW_W, VIEW_H, MOTH_SPEED, MOTH_ACCEL, MOTH_FRICTION, FLARE_RADIUS,
  FLARE_COOLDOWN, FLARE_STUN, FLARE_DAMAGE, COMBO_WINDOW, COMBO_MAX,
  WAVE_CLEAR_BONUS, HERON_SCORE, START_LIVES, INVULN_TIME, SPORE_RADIUS,
} from './config.js';
import { mulberry32 } from './rng.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { makeMoth, makeWasp, makeParticle, steerBat, steerWasp, steerHeron, hits } from './entities.js';
import { WaveDirector, sporePoints } from './waves.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const sounds = new SoundBank();

function loadBest() {
  try {
    return Number(window.localStorage.getItem('lantern-moth-best') || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('lantern-moth-best', String(score));
  } catch {
    // Private mode or no storage: the best score just lives for this visit.
  }
}

function freshState() {
  return {
    screen: 'title',
    score: 0,
    best: loadBest(),
    lives: START_LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    moth: makeMoth(),
    enemies: [],
    heron: null,
    spores: [],
    particles: [],
    shake: 0,
    time: 0,
    waveBanner: '',
    waveSub: '',
    waveBannerTimer: 0,
    stats: { sporesEaten: 0, hotEaten: 0, flares: 0, heronsFelled: 0, bestCombo: 0 },
    betweenWaves: 0,
  };
}

const state = freshState();
const director = new WaveDirector(mulberry32((Date.now() % 2147483647) || 1));

// Screenshot mode: ?shot=start|play|storm|end&seed=N stages a fixed scene.
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
let shotMode = false;
if (shotName) {
  const seed = Number(params.get('seed') || 1);
  shotMode = applyShot(state, shotName, seed) !== false;
}

function startGame() {
  const best = state.best;
  Object.assign(state, freshState());
  state.best = best;
  state.screen = 'playing';
  director.startWave(1);
  state.waveBanner = 'WAVE 1';
  state.waveSub = 'eat the embers  ·  dodge the dark';
  state.waveBannerTimer = 2.2;
}

function endGame() {
  state.screen = 'over';
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.score);
  }
  sounds.gameOver();
  statusEl.textContent = `Game over. Final score ${state.score}. Best ${state.best}.`;
}

function fireFlare() {
  const moth = state.moth;
  if (moth.flareCooldown > 0) return;
  moth.flareCooldown = FLARE_COOLDOWN;
  moth.flareFlash = 1;
  state.stats.flares++;
  sounds.flare();
  // Stun every enemy inside the flare and hurt the heron.
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - moth.x, e.y - moth.y);
    if (d < FLARE_RADIUS + e.radius) {
      e.stun = FLARE_STUN;
      e.vx = 0;
      e.vy = 0;
    }
  }
  if (state.heron) {
    const d = Math.hypot(state.heron.x - moth.x, state.heron.y - moth.y);
    if (d < FLARE_RADIUS + state.heron.radius) {
      state.heron.hp -= FLARE_DAMAGE;
      state.heron.stun = FLARE_STUN;
      state.particles.push(...makeParticle(state.heron.x, state.heron.y, '#7fa8ff', 18, 260));
      if (state.heron.hp <= 0) {
        state.score += HERON_SCORE;
        state.stats.heronsFelled++;
        state.particles.push(...makeParticle(state.heron.x, state.heron.y, '#ffd166', 40, 320));
        state.particles.push(...makeParticle(state.heron.x, state.heron.y, '#7fa8ff', 30, 240));
        sounds.heronDown();
        state.heron = null;
      }
    }
  }
  state.particles.push(...makeParticle(moth.x, moth.y, '#fff3c4', 24, 300));
}

function mothHit(enemy) {
  const moth = state.moth;
  if (moth.invuln > 0) return;
  state.lives--;
  state.combo = 0;
  state.comboTimer = 0;
  moth.invuln = INVULN_TIME;
  state.shake = 1;
  state.particles.push(...makeParticle(moth.x, moth.y, '#ff6b5e', 26, 280));
  sounds.hit();
  // Knock the enemy back so it does not hit twice in the same breath.
  const dx = enemy.x - moth.x;
  const dy = enemy.y - moth.y;
  const d = Math.hypot(dx, dy) || 1;
  enemy.x += (dx / d) * 60;
  enemy.y += (dy / d) * 60;
  if (state.lives <= 0) endGame();
}

function updatePlaying(dt) {
  const moth = state.moth;

  // Movement: keys accelerate, mouse steers when no key is held.
  const mv = input.moveVector();
  if (mv.x !== 0 || mv.y !== 0) {
    moth.vx += mv.x * MOTH_ACCEL * dt;
    moth.vy += mv.y * MOTH_ACCEL * dt;
  } else if (input.mouseSeen) {
    const scaleX = VIEW_W / canvas.clientWidth;
    const scaleY = VIEW_H / canvas.clientHeight;
    const tx = input.mouseX * scaleX;
    const ty = input.mouseY * scaleY;
    const dx = tx - moth.x;
    const dy = ty - moth.y;
    const d = Math.hypot(dx, dy);
    if (d > 12) {
      // Full acceleration toward the pointer: the moth should keep up with it.
      moth.vx += (dx / d) * MOTH_ACCEL * dt;
      moth.vy += (dy / d) * MOTH_ACCEL * dt;
    }
  }
  const drag = Math.exp(-MOTH_FRICTION * dt);
  moth.vx *= drag;
  moth.vy *= drag;
  const speed = Math.hypot(moth.vx, moth.vy);
  if (speed > MOTH_SPEED) {
    moth.vx = (moth.vx / speed) * MOTH_SPEED;
    moth.vy = (moth.vy / speed) * MOTH_SPEED;
  }
  moth.x = Math.max(20, Math.min(VIEW_W - 20, moth.x + moth.vx * dt));
  moth.y = Math.max(60, Math.min(VIEW_H - 56, moth.y + moth.vy * dt));
  if (speed > 40) moth.face = Math.atan2(moth.vy, moth.vx);
  moth.wingPhase += dt * (8 + speed / 60);
  moth.invuln = Math.max(0, moth.invuln - dt);
  moth.flareCooldown = Math.max(0, moth.flareCooldown - dt);
  moth.flareFlash = Math.max(0, moth.flareFlash - dt * 2.5);

  if (input.wasPressed(' ')) fireFlare();

  // Spores drift slowly and glow hot near an enemy: the risk pays triple.
  for (const spore of state.spores) {
    spore.bob += dt;
    spore.x += Math.cos(spore.driftDir) * spore.drift * dt;
    spore.y += Math.sin(spore.driftDir) * spore.drift * dt * 0.4;
    if (spore.x < 40 || spore.x > VIEW_W - 40) spore.driftDir = Math.PI - spore.driftDir;
    if (spore.y < 80 || spore.y > VIEW_H - 50) spore.driftDir = -spore.driftDir;
    spore.hot = state.enemies.some((e) => Math.hypot(e.x - spore.x, e.y - spore.y) < 150)
      || (state.heron && Math.hypot(state.heron.x - spore.x, state.heron.y - spore.y) < 190);
  }

  // Pickups. Spores drift toward the moth when it comes close, so a near
  // miss still feeds the lantern.
  for (let i = state.spores.length - 1; i >= 0; i--) {
    const spore = state.spores[i];
    const dx = moth.x - spore.x;
    const dy = moth.y - spore.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 80 && dist > 1) {
      spore.x += (dx / dist) * 150 * dt;
      spore.y += (dy / dist) * 150 * dt;
    }
    if (dist < spore.radius + moth.radius + 14) {
      state.spores.splice(i, 1);
      state.combo = Math.min(state.combo + 1, COMBO_MAX);
      state.comboTimer = COMBO_WINDOW;
      state.stats.bestCombo = Math.max(state.stats.bestCombo, state.combo);
      const pts = sporePoints(spore, state.combo);
      state.score += pts;
      state.stats.sporesEaten++;
      if (spore.hot) {
        state.stats.hotEaten++;
        sounds.hotPickup();
      } else {
        sounds.pickup(state.combo);
      }
      state.particles.push(...makeParticle(spore.x, spore.y, spore.hot ? '#ff6b35' : '#ffd166', spore.hot ? 14 : 8, 160));
    }
  }

  // Combo decays.
  if (state.combo > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  // Enemies.
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    if (e.stun > 0) {
      e.stun -= dt;
    } else if (e.kind === 'bat') {
      steerBat(e, moth, dt);
    } else if (e.kind === 'wasp') {
      steerWasp(e, moth, dt);
    } else if (e.kind === 'spider') {
      e.sway += dt;
      if (e.state === 'descend') {
        e.y += e.vy * dt;
        if (e.y >= e.anchorY) {
          e.y = e.anchorY;
          e.state = 'hang';
          e.hangTimer = 3;
        }
      } else if (e.state === 'hang') {
        e.hangTimer -= dt;
        if (e.hangTimer <= 0) e.state = 'climb';
      } else {
        e.y -= e.vy * 1.4 * dt;
        if (e.y < -40) {
          // Back up top, drop somewhere new.
          e.x = 60 + Math.random() * (VIEW_W - 120);
          e.y = -30;
          e.anchorY = 40 + Math.random() * 140;
          e.state = 'descend';
        }
      }
    }
    if (hits(moth, e)) mothHit(e);
  }

  // The heron.
  if (state.heron) {
    const h = state.heron;
    if (h.stun > 0) {
      h.stun -= dt;
    } else {
      steerHeron(h, moth, dt);
    }
    if (h.spawnTimer <= 0 && state.enemies.length < 14) {
      h.spawnTimer = 2.5;
      const w = makeWasp({ next: () => Math.random() }, state.wave);
      w.x = h.x;
      w.y = h.y + 30;
      state.enemies.push(w);
    }
    if (hits(moth, h)) mothHit(h);
  }

  // New spawns from the director.
  const born = director.update(dt, state);
  for (const b of born) {
    if (b.kind === 'heron') state.heron = b;
    else if (b.kind === 'spore') state.spores.push(b);
    else state.enemies.push(b);
  }

  // Particles.
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  state.shake = Math.max(0, state.shake - dt * 2.2);

  // Wave clear: bonus, banner, next wave after a breath.
  if (director.waveCleared(state)) {
    if (state.betweenWaves <= 0) {
      const bonus = WAVE_CLEAR_BONUS * state.wave;
      state.score += bonus;
      sounds.waveClear();
      state.waveBanner = `WAVE ${state.wave} CLEAR  +${bonus}`;
      state.waveSub = '';
      state.waveBannerTimer = 2.0;
      state.betweenWaves = 2.4;
    }
  }
  if (state.betweenWaves > 0) {
    state.betweenWaves -= dt;
    if (state.betweenWaves <= 0 && state.screen === 'playing') {
      const next = state.wave + 1;
      director.startWave(next);
      state.wave = next;
      state.waveBanner = `WAVE ${next}`;
      state.waveSub = next % 5 === 0 ? 'the Night Heron is coming' : 'the garden grows darker';
      state.waveBannerTimer = 2.2;
    }
  }
  if (state.waveBannerTimer > 0) state.waveBannerTimer -= dt;
}

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

fitCanvas();
window.addEventListener('resize', fitCanvas);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!shotMode) {
    state.time += dt;
    if (state.screen === 'title') {
      // The moth hovers and the garden breathes behind the title.
      state.moth.wingPhase += dt * 10;
      state.moth.y = VIEW_H - 120 + Math.sin(state.time * 1.2) * 10;
      if (state.spores.length < 8 && Math.random() < dt * 0.5) {
        state.spores.push({
          kind: 'spore', x: 60 + Math.random() * (VIEW_W - 120), y: 120 + Math.random() * 420,
          radius: 8, hot: false, bob: Math.random() * 6, drift: 10, driftDir: Math.random() * 6,
        });
      }
      if (input.wasPressed('enter') || input.mouseDown) {
        sounds.unlock();
        startGame();
      }
    } else if (state.screen === 'playing') {
      updatePlaying(dt);
    } else if (state.screen === 'over') {
      if (input.wasPressed('r') || input.mouseDown) {
        sounds.unlock();
        startGame();
      }
    }
    input.endFrame();
  }

  drawGame(ctx, state);
  requestAnimationFrame(frame);
}

// First user gesture unlocks sound.
window.addEventListener('pointerdown', () => sounds.unlock(), { once: true });
window.addEventListener('keydown', () => sounds.unlock(), { once: true });

requestAnimationFrame(frame);
