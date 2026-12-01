// Screenshot scenes: `?shot=start|play|storm|end&seed=N` puts the game into a
// fixed, readable state and freezes it, so the screenshots are real renders
// of the game's own code with the same seed every time.
import { VIEW_W, VIEW_H } from './config.js';
import { makeMoth, makeBat, makeSpider, makeWasp, makeHeron, makeSpore } from './entities.js';
import { mulberry32, range } from './rng.js';

function scatterSpores(state, rng, count, hotChance) {
  state.spores = [];
  for (let i = 0; i < count; i++) {
    state.spores.push(makeSpore(rng, rng() < hotChance));
  }
}

function scatterBats(state, rng, count, wave) {
  for (let i = 0; i < count; i++) {
    const b = makeBat(rng, wave);
    b.x = range(rng, 120, VIEW_W - 120);
    b.y = range(rng, 120, VIEW_H - 220);
    b.vx = range(rng, -60, 60);
    b.vy = range(rng, -40, 40);
    state.enemies.push(b);
  }
}

export function applyShot(state, shot, seed) {
  const rng = mulberry32(seed);
  state.enemies = [];
  state.spores = [];
  state.particles = [];
  state.heron = null;
  state.shake = 0;
  state.moth = makeMoth();
  // Fixed clock: 0.52 puts the title and game-over prompts at full brightness
  // (their pulse is sin(time * 3), brightest near time * 3 = pi / 2).
  state.time = 0.52;

  if (shot === 'start') {
    state.screen = 'title';
    state.score = 0;
    state.lives = 3;
    state.wave = 1;
    state.combo = 0;
    state.comboTimer = 0;
    state.best = 12480;
    state.moth.x = VIEW_W / 2;
    state.moth.y = 560;
    scatterSpores(state, rng, 9, 0.2);
    return;
  }

  if (shot === 'play') {
    state.screen = 'playing';
    state.score = 2480;
    state.lives = 3;
    state.wave = 2;
    state.combo = 5;
    state.comboTimer = 2.1;
    state.best = 12480;
    state.moth.x = 560;
    state.moth.y = 380;
    state.moth.face = -0.6;
    scatterSpores(state, rng, 12, 0.3);
    scatterBats(state, rng, 4, 2);
    const sp = makeSpider(rng, 2);
    sp.x = 900;
    sp.y = 150;
    state.enemies.push(sp);
    const w = makeWasp(rng, 2);
    w.x = 980;
    w.y = 420;
    w.state = 'aim';
    w.dashX = -0.8;
    w.dashY = -0.4;
    state.enemies.push(w);
    return;
  }

  if (shot === 'storm') {
    state.screen = 'playing';
    state.score = 9840;
    state.lives = 2;
    state.wave = 5;
    state.combo = 8;
    state.comboTimer = 2.6;
    state.best = 12480;
    state.moth.x = 420;
    state.moth.y = 480;
    state.moth.face = 0.9;
    state.moth.flareFlash = 0.8;
    scatterSpores(state, rng, 10, 0.4);
    scatterBats(state, rng, 5, 5);
    const sp = makeSpider(rng, 5);
    sp.x = 240;
    sp.y = 200;
    state.enemies.push(sp);
    for (let i = 0; i < 3; i++) {
      const w = makeWasp(rng, 5);
      w.x = range(rng, 700, 1150);
      w.y = range(rng, 150, 550);
      w.state = 'aim';
      w.dashX = -0.9;
      w.dashY = range(rng, -0.3, 0.3);
      state.enemies.push(w);
    }
    const heron = makeHeron(rng);
    heron.x = 860;
    heron.y = 210;
    heron.hp = 3;
    state.heron = heron;
    return;
  }

  if (shot === 'end') {
    state.screen = 'over';
    state.score = 12480;
    state.lives = 0;
    state.wave = 6;
    state.combo = 0;
    state.comboTimer = 0;
    state.best = 12480;
    state.stats = { sporesEaten: 96, hotEaten: 21, flares: 14, heronsFelled: 1, bestCombo: 8 };
    scatterSpores(state, rng, 6, 0.2);
    scatterBats(state, rng, 2, 6);
    return;
  }

  return false; // unknown shot name: play normally
}
