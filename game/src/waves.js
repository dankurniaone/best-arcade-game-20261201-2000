// Wave director: decides what each wave throws at the garden, when, and
// when a wave is done. The main loop asks it for spawns and wave-clear.
import { VIEW_W, VIEW_H, waveRoster, SPORES_PER_WAVE } from './config.js';
import { makeBat, makeSpider, makeWasp, makeHeron, makeSpore } from './entities.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.spawnQueue = []; // kinds waiting to enter, in order
    this.spawnTimer = 0;
    this.betweenWaves = 0; // seconds of calm before the next wave
    this.heronAlive = false;
    this.sporesSpawned = 0;
  }

  startWave(wave) {
    this.wave = wave;
    const roster = waveRoster(wave);
    const queue = [];
    for (let i = 0; i < roster.bats; i++) queue.push('bat');
    for (let i = 0; i < roster.spiders; i++) queue.push('spider');
    for (let i = 0; i < roster.wasps; i++) queue.push('wasp');
    // Shuffle the queue so the wave never arrives in one predictable order.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    this.spawnQueue = queue;
    this.spawnTimer = 0.4;
    this.heronAlive = roster.heron;
    this.sporesSpawned = 0;
    return roster;
  }

  // Called every frame while a wave runs. Returns fresh entities to add.
  update(dt, state) {
    const born = [];
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = 0.55;
        const kind = this.spawnQueue.shift();
        if (kind === 'bat') born.push(makeBat(this.rng, this.wave));
        if (kind === 'spider') born.push(makeSpider(this.rng, this.wave));
        if (kind === 'wasp') born.push(makeWasp(this.rng, this.wave));
      }
    }
    // The heron enters once, at the start of its wave.
    if (this.heronAlive && !state.heron) {
      born.push(makeHeron(this.rng));
      this.heronAlive = 'flying';
    }
    // Spores trickle in through the wave so there is always something to chase.
    const want = Math.min(SPORES_PER_WAVE, 4 + this.wave);
    if (state.spores.length < want && this.sporesSpawned < SPORES_PER_WAVE + this.wave * 2) {
      const hot = this.rng() < 0.25;
      born.push(makeSpore(this.rng, hot));
      this.sporesSpawned++;
    }
    return born;
  }

  // A wave is cleared when the queue is empty, no enemy is left, and the
  // heron (if the wave had one) is gone.
  waveCleared(state) {
    return this.spawnQueue.length === 0 && state.enemies.length === 0 && !state.heron;
  }
}

// Points for a spore: base times combo, triple when it glows hot.
export function sporePoints(spore, combo) {
  const base = 10 * Math.max(1, combo);
  return spore.hot ? base * 3 : base;
}
