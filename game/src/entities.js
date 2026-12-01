// Entities: the moth, its enemies, the spores it eats, and the sparks they leave.
// Every entity is a plain object; the wave director spawns them, main.js moves them.
import {
  VIEW_W, VIEW_H, MOTH_RADIUS, BAT_RADIUS, SPIDER_RADIUS, WASP_RADIUS,
  HERON_RADIUS, HERON_HP, SPORE_RADIUS, BAT_SPEED, SPIDER_SPEED, WASP_SPEED,
} from './config.js';
import { range } from './rng.js';

export function makeMoth() {
  return {
    kind: 'moth',
    x: VIEW_W / 2,
    y: VIEW_H - 120,
    vx: 0,
    vy: 0,
    radius: MOTH_RADIUS,
    face: -Math.PI / 2, // nose direction, for drawing the wings
    wingPhase: 0,
    invuln: 0,
    flareCooldown: 0,
    flareFlash: 0,
  };
}

export function makeBat(rng, wave) {
  const fromLeft = rng() < 0.5;
  return {
    kind: 'bat',
    x: fromLeft ? -30 : VIEW_W + 30,
    y: range(rng, 60, VIEW_H - 160),
    vx: 0,
    vy: 0,
    radius: BAT_RADIUS,
    speed: BAT_SPEED + wave * 12,
    wingPhase: rng() * Math.PI * 2,
    stun: 0,
    wobble: range(rng, 0, Math.PI * 2),
  };
}

export function makeSpider(rng, wave) {
  return {
    kind: 'spider',
    x: range(rng, 60, VIEW_W - 60),
    y: -30,
    anchorY: range(rng, 40, 180), // how far down its thread lets it hang
    vy: SPIDER_SPEED + wave * 6,
    radius: SPIDER_RADIUS,
    stun: 0,
    sway: range(rng, 0, Math.PI * 2),
    state: 'descend', // descend, hang, climb
    hangTimer: 0,
  };
}

export function makeWasp(rng, wave) {
  const edge = Math.floor(rng() * 4);
  let x = 0;
  let y = 0;
  if (edge === 0) { x = range(rng, 0, VIEW_W); y = -30; }
  if (edge === 1) { x = range(rng, 0, VIEW_W); y = VIEW_H + 30; }
  if (edge === 2) { x = -30; y = range(rng, 0, VIEW_H); }
  if (edge === 3) { x = VIEW_W + 30; y = range(rng, 0, VIEW_H); }
  return {
    kind: 'wasp',
    x,
    y,
    vx: 0,
    vy: 0,
    radius: WASP_RADIUS,
    speed: WASP_SPEED + wave * 10,
    stun: 0,
    // Wasps telegraph, then dash in a straight line.
    state: 'aim',
    aimTimer: 0.7,
    dashX: 0,
    dashY: 0,
  };
}

export function makeHeron(rng) {
  return {
    kind: 'heron',
    x: VIEW_W / 2,
    y: -70,
    vx: 0,
    vy: 0,
    radius: HERON_RADIUS,
    hp: HERON_HP,
    maxHp: HERON_HP,
    stun: 0,
    sweep: 0, // phase of the sweeping flight
    spawnTimer: 2.5, // wasps it sheds while it flies
  };
}

export function makeSpore(rng, hot) {
  return {
    kind: 'spore',
    x: range(rng, 50, VIEW_W - 50),
    y: range(rng, 90, VIEW_H - 60),
    radius: SPORE_RADIUS,
    hot: Boolean(hot),
    bob: range(rng, 0, Math.PI * 2),
    drift: range(rng, 8, 22), // slow drift speed
    driftDir: range(rng, 0, Math.PI * 2),
  };
}

export function makeParticle(x, y, color, count, speed) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3 });
  }
  return parts;
}

// Steering: how each enemy chases the moth. Kept here so the director
// and the main loop both read the same behaviour.
export function steerBat(bat, moth, dt) {
  const dx = moth.x - bat.x;
  const dy = moth.y - bat.y;
  const d = Math.hypot(dx, dy) || 1;
  const wob = Math.sin(bat.wobble) * 40;
  bat.vx += ((dx / d) * bat.speed + -dy / d * wob - bat.vx) * Math.min(1, dt * 2.2);
  bat.vy += ((dy / d) * bat.speed + dx / d * wob - bat.vy) * Math.min(1, dt * 2.2);
  bat.x += bat.vx * dt;
  bat.y += bat.vy * dt;
  bat.wobble += dt * 3;
}

export function steerWasp(wasp, moth, dt) {
  if (wasp.state === 'aim') {
    wasp.aimTimer -= dt;
    const dx = moth.x - wasp.x;
    const dy = moth.y - wasp.y;
    const d = Math.hypot(dx, dy) || 1;
    wasp.dashX = dx / d;
    wasp.dashY = dy / d;
    wasp.vx *= 0.9;
    wasp.vy *= 0.9;
    if (wasp.aimTimer <= 0) wasp.state = 'dash';
  } else {
    wasp.vx = wasp.dashX * wasp.speed;
    wasp.vy = wasp.dashY * wasp.speed;
    // A dash that leaves the garden turns the wasp around to aim again.
    if (wasp.x < -60 || wasp.x > VIEW_W + 60 || wasp.y < -60 || wasp.y > VIEW_H + 60) {
      wasp.state = 'aim';
      wasp.aimTimer = 0.8;
      wasp.x = Math.max(20, Math.min(VIEW_W - 20, wasp.x));
      wasp.y = Math.max(20, Math.min(VIEW_H - 20, wasp.y));
    }
  }
  wasp.x += wasp.vx * dt;
  wasp.y += wasp.vy * dt;
}

export function steerHeron(heron, moth, dt) {
  // The heron sweeps in wide arcs across the garden, dipping toward the moth.
  heron.sweep += dt;
  const targetX = VIEW_W / 2 + Math.sin(heron.sweep * 0.9) * (VIEW_W / 2 - 90);
  const targetY = 150 + Math.sin(heron.sweep * 1.7) * 90 + Math.max(0, (moth.y - 200)) * 0.25;
  heron.vx += (targetX - heron.x) * Math.min(1, dt * 1.6) * 2.4;
  heron.vy += (targetY - heron.y) * Math.min(1, dt * 1.6) * 2.4;
  heron.x += heron.vx * dt;
  heron.y += heron.vy * dt;
  heron.spawnTimer -= dt;
}

export function hits(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}
