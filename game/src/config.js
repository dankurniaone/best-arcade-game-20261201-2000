// Tuning for Lantern Moth: every number the game balances on lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const MOTH_SPEED = 420; // pixels per second
export const MOTH_RADIUS = 16;
export const MOTH_ACCEL = 2600;
export const MOTH_FRICTION = 6.5;

export const FLARE_RADIUS = 150;
export const FLARE_COOLDOWN = 3.0; // seconds
export const FLARE_STUN = 1.2; // seconds an enemy stays stunned
export const FLARE_DAMAGE = 1; // heron health lost per flare hit

export const COMBO_WINDOW = 3.0; // seconds between pickups to keep the chain
export const COMBO_MAX = 8;
export const SPORE_SCORE = 10;
export const HOT_SPORE_MULT = 3; // spores drifting near an enemy pay triple
export const WAVE_CLEAR_BONUS = 100; // times the wave number
export const HERON_SCORE = 500;

export const START_LIVES = 3;
export const INVULN_TIME = 2.0; // seconds after a hit

export const BAT_SPEED = 150;
export const BAT_RADIUS = 18;
export const SPIDER_SPEED = 90;
export const SPIDER_RADIUS = 14;
export const WASP_SPEED = 300;
export const WASP_RADIUS = 12;
export const HERON_RADIUS = 46;
export const HERON_HP = 6;

export const SPORE_RADIUS = 8;
export const SPORES_PER_WAVE = 14;

// Wave director: how many of each enemy a wave throws at the garden.
export function waveRoster(wave) {
  const bats = Math.min(2 + wave, 10);
  const spiders = wave >= 2 ? Math.min(wave - 1, 6) : 0;
  const wasps = wave >= 3 ? Math.min(wave - 2, 7) : 0;
  const heron = wave % 5 === 0;
  return { bats, spiders, wasps, heron };
}
