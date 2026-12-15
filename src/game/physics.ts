import { soundEngine } from './audio';
import {
  ActiveSpecialEvent,
  MagneticMode,
  Particle,
  ParticleType,
  SimulationWorld,
  SpecialEventType,
  StarDot,
} from './types';

const BEST_SCORE_KEY = 'the_magnet_best_score_v1';

const EVENT_DEFINITIONS: Record<
  SpecialEventType,
  { label: string; description: string; duration: number }
> = {
  gravity_burst: {
    label: 'GRAVITY BURST',
    description: 'Central singularity pulling all particles inward',
    duration: 6.0,
  },
  magnetic_reversal: {
    label: 'MAGNETIC REVERSAL',
    description: 'Attraction and repulsion controls inverted',
    duration: 7.0,
  },
  particle_storm: {
    label: 'PARTICLE STORM',
    description: 'Massive particle wave incoming from all edges',
    duration: 5.5,
  },
  speed_surge: {
    label: 'SPEED SURGE',
    description: 'All particles accelerated to high velocity',
    duration: 7.0,
  },
  chaos_mode: {
    label: 'CHAOS MODE',
    description: 'Particles randomly invert magnetic polarity',
    duration: 8.0,
  },
};

const EVENT_ORDER: SpecialEventType[] = [
  'gravity_burst',
  'magnetic_reversal',
  'particle_storm',
  'speed_surge',
  'chaos_mode',
];

export function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.floor(score)));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function createStarfield(width: number, height: number): StarDot[] {
  const count = Math.min(110, Math.max(45, Math.floor((width * height) / 14000)));
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.7 + Math.random() * 1.6,
      alpha: 0.15 + Math.random() * 0.45,
      twinkleSpeed: 0.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      driftX: (Math.random() - 0.5) * 6,
      driftY: (Math.random() - 0.5) * 6,
    });
  }
  return stars;
}

export function computeFieldRadius(width: number, height: number): number {
  const minDim = Math.min(width, height);
  return Math.max(185, Math.min(295, minDim * 0.34));
}

export function createWorld(width: number, height: number): SimulationWorld {
  const cx = width / 2;
  const cy = height / 2;
  const bestScore = loadBestScore();

  const world: SimulationWorld = {
    width,
    height,
    status: 'MENU',
    magnet: {
      x: cx,
      y: cy,
      targetX: cx,
      targetY: cy,
      coreRadius: 16,
      fieldRadius: computeFieldRadius(width, height),
      selectedMode: 'attract',
      effectiveMode: 'attract',
      isPointerDown: false,
      mouseOverride: null,
      inputSource: 'mouse',
      invulnerableTimer: 0,
      pulsePhase: 0,
      collectPulse: 0,
      switchPulse: 0,
    },
    particles: [],
    bursts: [],
    shockwaves: [],
    floatingTexts: [],
    stars: createStarfield(width, height),
    score: 0,
    bestScore,
    isNewBest: false,
    lives: 3,
    maxLives: 3,
    level: 1,
    elapsedTime: 0,
    nextId: 1,
    spawnAccumulator: 0,
    goldTimer: 7.5,
    nextDifficultyTime: 15,
    nextEventTime: 30,
    lastEventType: null,
    activeEvent: null,
    pendingWarning: null,
    screenShake: 0,
    dangerAudioCooldown: 0,
    comboCount: 0,
    comboTimer: 0,
    demoTime: 0,
    gameOverTimer: 0,
  };

  seedDemoParticles(world);
  return world;
}

export function resizeWorld(world: SimulationWorld, width: number, height: number): void {
  if (width <= 0 || height <= 0) return;
  const scaleX = world.width > 0 ? width / world.width : 1;
  const scaleY = world.height > 0 ? height / world.height : 1;

  world.width = width;
  world.height = height;
  world.magnet.fieldRadius = computeFieldRadius(width, height);
  world.magnet.x = Math.max(20, Math.min(width - 20, world.magnet.x * scaleX));
  world.magnet.y = Math.max(20, Math.min(height - 20, world.magnet.y * scaleY));
  world.magnet.targetX = Math.max(20, Math.min(width - 20, world.magnet.targetX * scaleX));
  world.magnet.targetY = Math.max(20, Math.min(height - 20, world.magnet.targetY * scaleY));

  for (const p of world.particles) {
    p.x = Math.max(24, Math.min(width - 24, p.x * scaleX));
    p.y = Math.max(24, Math.min(height - 24, p.y * scaleY));
    p.prevX = p.x;
    p.prevY = p.y;
  }

  world.stars = createStarfield(width, height);
}

export function seedDemoParticles(world: SimulationWorld): void {
  world.particles = [];
  world.bursts = [];
  world.shockwaves = [];
  world.floatingTexts = [];

  for (let i = 0; i < 14; i++) {
    spawnParticle(world, 'blue', true);
  }
  for (let i = 0; i < 6; i++) {
    spawnParticle(world, 'red', true);
  }
  spawnParticle(world, 'gold', true);
}

export function startNewGame(world: SimulationWorld): void {
  const cx = world.width / 2;
  const cy = world.height / 2;

  world.status = 'PLAYING';
  world.particles = [];
  world.bursts = [];
  world.shockwaves = [];
  world.floatingTexts = [];
  world.score = 0;
  world.isNewBest = false;
  world.lives = 3;
  world.level = 1;
  world.elapsedTime = 0;
  world.spawnAccumulator = 0;
  world.goldTimer = 6.5;
  world.nextDifficultyTime = 15;
  world.nextEventTime = 30;
  world.lastEventType = null;
  world.activeEvent = null;
  world.pendingWarning = null;
  world.screenShake = 0;
  world.comboCount = 0;
  world.comboTimer = 0;
  world.gameOverTimer = 0;

  world.magnet.x = cx;
  world.magnet.y = cy;
  world.magnet.targetX = cx;
  world.magnet.targetY = cy;
  world.magnet.selectedMode = 'attract';
  world.magnet.effectiveMode = 'attract';
  world.magnet.mouseOverride = null;
  world.magnet.invulnerableTimer = 1.0;
  world.magnet.collectPulse = 0;
  world.magnet.switchPulse = 0.5;

  // Friendly initial wave: plenty of blue particles and a couple slow distant reds
  for (let i = 0; i < 11; i++) {
    spawnParticle(world, 'blue', true);
  }
  for (let i = 0; i < 3; i++) {
    spawnParticle(world, 'red', true);
  }
}

function getSafeSpawnPosition(
  world: SimulationWorld,
  interior: boolean,
  minSafeDist: number
): { x: number; y: number; vx: number; vy: number } {
  const w = world.width;
  const h = world.height;
  const mx = world.magnet.x;
  const my = world.magnet.y;

  if (interior) {
    for (let attempt = 0; attempt < 15; attempt++) {
      const x = 44 + Math.random() * Math.max(40, w - 88);
      const y = 44 + Math.random() * Math.max(40, h - 88);
      if (Math.hypot(x - mx, y - my) >= minSafeDist) {
        const angle = Math.random() * Math.PI * 2;
        return { x, y, vx: Math.cos(angle), vy: Math.sin(angle) };
      }
    }
  }

  // Spawn from edges moving inward with a natural angled trajectory
  const edge = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  const margin = 18;

  if (edge === 0) {
    x = margin + Math.random() * Math.max(20, w - margin * 2);
    y = margin;
  } else if (edge === 1) {
    x = w - margin;
    y = margin + Math.random() * Math.max(20, h - margin * 2);
  } else if (edge === 2) {
    x = margin + Math.random() * Math.max(20, w - margin * 2);
    y = h - margin;
  } else {
    x = margin;
    y = margin + Math.random() * Math.max(20, h - margin * 2);
  }

  // Ensure edge spawn isn't right on top of magnet if magnet is near edge
  if (Math.hypot(x - mx, y - my) < minSafeDist) {
    x = mx < w / 2 ? w - margin : margin;
    y = my < h / 2 ? h - margin : margin;
  }

  const targetX = w * (0.2 + Math.random() * 0.6);
  const targetY = h * (0.2 + Math.random() * 0.6);
  const angle = Math.atan2(targetY - y, targetX - x) + (Math.random() - 0.5) * 0.65;

  return { x, y, vx: Math.cos(angle), vy: Math.sin(angle) };
}

export function spawnParticle(
  world: SimulationWorld,
  type: ParticleType,
  interior: boolean = false
): Particle {
  const speedScale = 1 + Math.min(1.45, (world.level - 1) * 0.14);
  const isBeginnerPhase = world.status === 'PLAYING' && world.elapsedTime < 20;
  const beginnerFactor = isBeginnerPhase ? 0.78 : 1.0;

  let baseSpeed = 88 * speedScale * beginnerFactor;
  let radius = 7.5;
  let mass = 1.0;
  let minSafeDist = 140;

  if (type === 'red') {
    baseSpeed = 96 * speedScale * beginnerFactor;
    radius = 9;
    mass = 1.25;
    minSafeDist = 190;
  } else if (type === 'gold') {
    baseSpeed = 128 * speedScale;
    radius = 9.5;
    mass = 0.85;
    minSafeDist = 165;
  } else if (type === 'purple') {
    baseSpeed = 112 * speedScale;
    radius = 8.5;
    mass = 1.05;
    minSafeDist = 185;
  }

  const speedJitter = 0.85 + Math.random() * 0.32;
  const finalSpeed = baseSpeed * speedJitter;
  const pos = getSafeSpawnPosition(world, interior, minSafeDist);

  const particle: Particle = {
    id: world.nextId++,
    type,
    x: pos.x,
    y: pos.y,
    prevX: pos.x,
    prevY: pos.y,
    vx: pos.vx * finalSpeed,
    vy: pos.vy * finalSpeed,
    radius,
    mass,
    baseSpeed: finalSpeed,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 4.5,
    trail: [{ x: pos.x, y: pos.y }],
    chaosTimer: 1.4 + Math.random() * 1.8,
    chaosFlipped: false,
    polarityFlash: 0,
    pulsePhase: Math.random() * Math.PI * 2,
    nearDanger: false,
    spawnAge: 0,
  };

  world.particles.push(particle);
  return particle;
}

function addBurst(
  world: SimulationWorld,
  x: number,
  y: number,
  color: string,
  count: number,
  speedRange: [number, number]
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
    const life = 0.35 + Math.random() * 0.35;
    world.bursts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 1.8 + Math.random() * 2.8,
      color,
      alpha: 1,
      life,
      maxLife: life,
    });
  }
}

function addShockwave(
  world: SimulationWorld,
  x: number,
  y: number,
  color: string,
  maxRadius: number,
  lineWidth: number = 2.5
): void {
  world.shockwaves.push({
    x,
    y,
    radius: 10,
    maxRadius,
    color,
    alpha: 0.9,
    lineWidth,
  });
}

function addFloatingText(
  world: SimulationWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  scale: number = 1
): void {
  world.floatingTexts.push({
    x,
    y,
    vy: -48,
    text,
    color,
    alpha: 1,
    life: 0.85,
    maxLife: 0.85,
    scale,
  });
}

function pickNextEventType(lastType: SpecialEventType | null): SpecialEventType {
  const candidates = EVENT_ORDER.filter((e) => e !== lastType);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function triggerSpecialEvent(world: SimulationWorld, type: SpecialEventType): void {
  const def = EVENT_DEFINITIONS[type];
  const active: ActiveSpecialEvent = {
    type,
    label: def.label,
    description: def.description,
    timeLeft: def.duration,
    duration: def.duration,
  };
  world.activeEvent = active;
  world.lastEventType = type;

  soundEngine.playSpecialEvent(type);

  if (type === 'gravity_burst') {
    addShockwave(world, world.width / 2, world.height / 2, '#38BDF8', 220, 3);
    world.screenShake = Math.max(world.screenShake, 5);
  } else if (type === 'particle_storm') {
    const stormCount = Math.min(18, 10 + world.level * 2);
    for (let i = 0; i < stormCount; i++) {
      const r = Math.random();
      const pType: ParticleType =
        r < 0.58 ? 'blue' : r < 0.86 ? 'red' : r < 0.94 ? 'gold' : 'purple';
      spawnParticle(world, pType, false);
    }
    addShockwave(world, world.magnet.x, world.magnet.y, '#A855F7', 170, 2.5);
  } else if (type === 'chaos_mode') {
    for (const p of world.particles) {
      if (Math.random() < 0.45) {
        p.chaosFlipped = !p.chaosFlipped;
        p.polarityFlash = 1;
      }
    }
  } else if (type === 'magnetic_reversal') {
    addShockwave(world, world.magnet.x, world.magnet.y, '#F43F5E', 160, 2.5);
  }
}

function distPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}

export function getEffectiveMode(world: SimulationWorld): MagneticMode {
  const intended = world.magnet.mouseOverride ?? world.magnet.selectedMode;
  if (world.activeEvent?.type === 'magnetic_reversal') {
    return intended === 'attract' ? 'repel' : 'attract';
  }
  return intended;
}

export function triggerGameOverScatter(world: SimulationWorld): void {
  world.status = 'GAME_OVER';
  world.gameOverTimer = 0;
  world.screenShake = 14;
  world.activeEvent = null;
  world.pendingWarning = null;

  const mx = world.magnet.x;
  const my = world.magnet.y;

  addShockwave(world, mx, my, '#F43F5E', Math.max(world.width, world.height) * 0.45, 4);
  addBurst(world, mx, my, '#F43F5E', 28, [160, 460]);
  addBurst(world, mx, my, '#38BDF8', 18, [120, 340]);

  for (const p of world.particles) {
    const dx = p.x - mx;
    const dy = p.y - my;
    const dist = Math.hypot(dx, dy) || 1;
    const impulse = 420 + Math.random() * 340;
    p.vx = (dx / dist) * impulse + (Math.random() - 0.5) * 90;
    p.vy = (dy / dist) * impulse + (Math.random() - 0.5) * 90;
  }

  soundEngine.playGameOver();
}

export function stepWorld(world: SimulationWorld, rawDt: number): void {
  const dt = Math.min(0.035, Math.max(0.001, rawDt));

  // Update background starfield in all visible states except PAUSED
  if (world.status !== 'PAUSED') {
    for (const s of world.stars) {
      s.phase += s.twinkleSpeed * dt;
      s.x += s.driftX * dt;
      s.y += s.driftY * dt;
      if (s.x < 0) s.x += world.width;
      if (s.x > world.width) s.x -= world.width;
      if (s.y < 0) s.y += world.height;
      if (s.y > world.height) s.y -= world.height;
    }
  }

  if (world.status === 'PAUSED') {
    return;
  }

  // Smoothly interpolate magnet position toward pointer target (super snappy)
  if (world.status === 'MENU') {
    world.demoTime += dt;
    const cx = world.width / 2;
    const cy = world.height / 2;
    const rx = Math.min(world.width * 0.28, 260);
    const ry = Math.min(world.height * 0.2, 145);
    world.magnet.targetX = cx + Math.sin(world.demoTime * 0.85) * rx;
    world.magnet.targetY = cy + Math.sin(world.demoTime * 1.7) * ry;
    world.magnet.selectedMode = Math.sin(world.demoTime * 0.65) > -0.25 ? 'attract' : 'repel';
  }

  const lerpFactor = 1 - Math.exp(-32 * dt);
  world.magnet.x += (world.magnet.targetX - world.magnet.x) * lerpFactor;
  world.magnet.y += (world.magnet.targetY - world.magnet.y) * lerpFactor;
  world.magnet.pulsePhase += dt * 3.4;
  world.magnet.collectPulse = Math.max(0, world.magnet.collectPulse - dt * 3.8);
  world.magnet.switchPulse = Math.max(0, world.magnet.switchPulse - dt * 3.0);
  world.magnet.invulnerableTimer = Math.max(0, world.magnet.invulnerableTimer - dt);
  world.magnet.effectiveMode = getEffectiveMode(world);
  world.screenShake = Math.max(0, world.screenShake - dt * 28);

  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.comboCount = 0;
    }
  }

  if (world.status === 'GAME_OVER') {
    world.gameOverTimer += dt;
    updateEffects(world, dt);
    // Scatter particles outward smoothly with damping
    for (const p of world.particles) {
      p.prevX = p.x;
      p.prevY = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.pow(0.96, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      p.angle += p.spin * dt;
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 14) p.trail.shift();
    }
    return;
  }

  // Active gameplay progression & spawning
  if (world.status === 'PLAYING') {
    world.elapsedTime += dt;

    // Every 15 seconds: level up difficulty
    if (world.elapsedTime >= world.nextDifficultyTime) {
      world.level += 1;
      world.nextDifficultyTime += 15;
    }

    // Special events every 30 seconds with a 2.5s warning prior
    const warningLead = 2.5;
    if (!world.activeEvent && !world.pendingWarning && world.elapsedTime >= world.nextEventTime - warningLead) {
      const nextType = pickNextEventType(world.lastEventType);
      world.pendingWarning = {
        type: nextType,
        label: EVENT_DEFINITIONS[nextType].label,
        timeLeft: Math.max(0.1, world.nextEventTime - world.elapsedTime),
        duration: warningLead,
      };
      soundEngine.playEventWarning();
    }

    if (world.pendingWarning) {
      world.pendingWarning.timeLeft -= dt;
      if (world.pendingWarning.timeLeft <= 0) {
        const typeToRun = world.pendingWarning.type;
        world.pendingWarning = null;
        world.nextEventTime += 30;
        triggerSpecialEvent(world, typeToRun);
      }
    }

    if (world.activeEvent) {
      world.activeEvent.timeLeft -= dt;
      if (world.activeEvent.timeLeft <= 0) {
        world.activeEvent = null;
        // Restore normal polarity on particles after chaos mode
        for (const p of world.particles) {
          if (p.type !== 'purple') {
            p.chaosFlipped = false;
          }
        }
      }
    }

    // Dynamic spawn cap & rate
    const isBeginner = world.elapsedTime < 20;
    const maxParticles = isBeginner
      ? 16
      : Math.min(54, 18 + (world.level - 1) * 5);
    const spawnRate = isBeginner
      ? 1.15
      : Math.min(4.8, 1.4 + (world.level - 1) * 0.42);

    if (world.particles.length < maxParticles) {
      world.spawnAccumulator += dt * spawnRate;
      while (world.spawnAccumulator >= 1 && world.particles.length < maxParticles) {
        world.spawnAccumulator -= 1;

        // Determine particle type probability based on level / time
        const redChance = isBeginner
          ? 0.22
          : Math.min(0.46, 0.27 + (world.level - 1) * 0.035);
        const purpleChance =
          world.elapsedTime < 20
            ? 0
            : Math.min(0.18, 0.05 + Math.max(0, world.level - 2) * 0.03);

        const roll = Math.random();
        let nextType: ParticleType = 'blue';
        if (roll < redChance) {
          nextType = 'red';
        } else if (roll < redChance + purpleChance) {
          nextType = 'purple';
        }
        spawnParticle(world, nextType, false);
      }
    }

    // Periodic Gold bonus particles
    world.goldTimer -= dt;
    if (world.goldTimer <= 0) {
      world.goldTimer = Math.max(6.5, 11 - world.level * 0.4) + Math.random() * 4;
      const goldCount = world.particles.filter((p) => p.type === 'gold').length;
      if (goldCount < 2) {
        spawnParticle(world, 'gold', false);
      }
    }
  } else if (world.status === 'MENU') {
    // Keep demo arena lively
    const blueCount = world.particles.filter((p) => p.type === 'blue').length;
    const redCount = world.particles.filter((p) => p.type === 'red').length;
    if (blueCount < 12) spawnParticle(world, 'blue', false);
    if (redCount < 6) spawnParticle(world, 'red', false);
  }

  // Physics simulation step
  const mx = world.magnet.x;
  const my = world.magnet.y;
  const fieldRadius = world.magnet.fieldRadius;
  const effectiveMode = world.magnet.effectiveMode;

  // On touch devices, field force engages cleanly while touching & holding (and in desktop mouse mode, always active + 25% boost when button held)
  const isFieldApplying =
    world.status === 'MENU' ||
    world.magnet.inputSource === 'mouse' ||
    world.magnet.isPointerDown;

  const holdBoost = world.magnet.mouseOverride ? 1.25 : 1.0;
  const modeSign = effectiveMode === 'attract' ? 1 : -1;
  const isGravityBurst = world.activeEvent?.type === 'gravity_burst';
  const isSpeedSurge = world.activeEvent?.type === 'speed_surge';
  const isChaosMode = world.activeEvent?.type === 'chaos_mode';

  const centerX = world.width / 2;
  const centerY = world.height / 2;

  let anyRedDanger = false;
  const collectedIds = new Set<number>();
  let tookDamageThisFrame = false;

  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    p.prevX = p.x;
    p.prevY = p.y;
    p.spawnAge += dt;
    p.pulsePhase += dt * 4.5;
    p.angle += p.spin * dt;
    p.polarityFlash = Math.max(0, p.polarityFlash - dt * 2.2);

    // Purple chaos behavior & Chaos Mode event behavior
    if (p.type === 'purple' || isChaosMode) {
      p.chaosTimer -= dt;
      if (p.chaosTimer <= 0) {
        p.chaosTimer = p.type === 'purple' ? 1.7 + Math.random() * 1.6 : 1.3 + Math.random() * 1.5;
        if (Math.random() < 0.55) {
          p.chaosFlipped = !p.chaosFlipped;
          p.polarityFlash = 1;
        } else {
          // Sudden tangential swerve
          const swerve = (Math.random() - 0.5) * 2.1;
          const cos = Math.cos(swerve);
          const sin = Math.sin(swerve);
          const nvx = p.vx * cos - p.vy * sin;
          const nvy = p.vx * sin + p.vy * cos;
          p.vx = nvx;
          p.vy = nvy;
          p.polarityFlash = 0.7;
        }
      }
    }

    let ax = 0;
    let ay = 0;

    // Magnetic force toward/away from cursor
    const dx = mx - p.x;
    const dy = my - p.y;
    const dist = Math.hypot(dx, dy);

    if (isFieldApplying && dist < fieldRadius && dist > 0.001) {
      const normalized = 1 - dist / fieldRadius;
      // Smooth non-linear inverse distance falloff: very responsive up close, gentle at rim
      const falloff = Math.pow(normalized, 1.35) + (32 / (dist + 34)) * normalized;

      let typeResponsiveness = 1.0;
      if (p.type === 'blue') typeResponsiveness = 1.15;
      else if (p.type === 'gold') typeResponsiveness = 1.08;
      else if (p.type === 'red') typeResponsiveness = 0.98;
      else if (p.type === 'purple') typeResponsiveness = 1.05;

      const flipSign = p.chaosFlipped ? -1 : 1;
      const baseStrength = 1080 * holdBoost * typeResponsiveness;
      const force = (baseStrength * falloff * modeSign * flipSign) / p.mass;

      const dirX = dx / dist;
      const dirY = dy / dist;
      ax += dirX * force;
      ay += dirY * force;

      // Subtle orbital swirl on purple particles
      if (p.type === 'purple') {
        ax += -dirY * force * 0.25;
        ay += dirX * force * 0.25;
      }
    }

    // Gravity Burst special event: central pull
    if (isGravityBurst) {
      const gdx = centerX - p.x;
      const gdy = centerY - p.y;
      const gdist = Math.hypot(gdx, gdy);
      if (gdist > 8) {
        const gForce = 420 / p.mass;
        ax += (gdx / gdist) * gForce;
        ay += (gdy / gdist) * gForce;
      }
    }

    // Gentle organic drift steering so particles feel alive rather than robotic straight lines
    const wanderAngle = Math.sin(p.pulsePhase * 0.5 + p.id) * 0.35;
    ax += Math.cos(wanderAngle) * 18;
    ay += Math.sin(wanderAngle) * 18;

    // Integrate velocity with inertia & smooth viscous friction
    p.vx += ax * dt;
    p.vy += ay * dt;

    const friction = Math.pow(0.987, dt * 60);
    p.vx *= friction;
    p.vy *= friction;

    // Maintain healthy min/max speed bounds so particles never stall or teleport
    const speed = Math.hypot(p.vx, p.vy);
    const surgeMult = isSpeedSurge ? 1.55 : 1.0;
    const minSpd = p.baseSpeed * 0.52 * surgeMult;
    const maxSpd = (isSpeedSurge ? 660 : 520) + (world.level - 1) * 18;

    if (speed < minSpd) {
      if (speed > 0.001) {
        const boost = minSpd / speed;
        p.vx *= 1 + (boost - 1) * Math.min(1, dt * 4);
        p.vy *= 1 + (boost - 1) * Math.min(1, dt * 4);
      } else {
        const a = Math.random() * Math.PI * 2;
        p.vx = Math.cos(a) * minSpd;
        p.vy = Math.sin(a) * minSpd;
      }
    } else if (speed > maxSpd) {
      const clampScale = maxSpd / speed;
      p.vx *= clampScale;
      p.vy *= clampScale;
    }

    // Integrate position
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Soft arena boundary containment & bounce (prevents stuck or lost particles)
    const pad = p.radius + 10;
    const bounce = 0.88;
    if (p.x < pad) {
      p.x = pad;
      p.vx = Math.abs(p.vx) * bounce + 24;
    } else if (p.x > world.width - pad) {
      p.x = world.width - pad;
      p.vx = -Math.abs(p.vx) * bounce - 24;
    }
    if (p.y < pad) {
      p.y = pad;
      p.vy = Math.abs(p.vy) * bounce + 24;
    } else if (p.y > world.height - pad) {
      p.y = world.height - pad;
      p.vy = -Math.abs(p.vy) * bounce - 24;
    }

    // Record ribbon trail
    const lastTrail = p.trail[p.trail.length - 1];
    if (!lastTrail || Math.hypot(p.x - lastTrail.x, p.y - lastTrail.y) >= 2.2) {
      p.trail.push({ x: p.x, y: p.y });
      const maxTrailLen = isSpeedSurge ? 15 : 11;
      if (p.trail.length > maxTrailLen) {
        p.trail.shift();
      }
    }

    // Proximity warning for Red & Purple hazards
    const coreDist = distPointToSegment(mx, my, p.prevX, p.prevY, p.x, p.y);
    if ((p.type === 'red' || p.type === 'purple') && world.status === 'PLAYING') {
      const approaching = (mx - p.x) * p.vx + (my - p.y) * p.vy > 0;
      p.nearDanger = coreDist < 105 && approaching;
      if (p.nearDanger && coreDist < 85) {
        anyRedDanger = true;
      }
    } else {
      p.nearDanger = false;
    }

    // Core collision check
    const collectRadius = world.magnet.coreRadius + p.radius + (p.type === 'blue' || p.type === 'gold' ? 7 : -1);
    if (coreDist <= collectRadius) {
      if (p.type === 'blue') {
        collectedIds.add(p.id);
        world.magnet.collectPulse = 1;
        addBurst(world, p.x, p.y, '#38BDF8', 11, [70, 210]);
        addShockwave(world, p.x, p.y, '#38BDF8', 46, 2);
        if (world.status === 'PLAYING') {
          world.score += 10;
          world.comboCount += 1;
          world.comboTimer = 1.4;
          addFloatingText(world, p.x, p.y - 10, '+10', '#7DD3FC', 1);
          soundEngine.playBlueCollect(world.comboCount);
        }
      } else if (p.type === 'gold') {
        collectedIds.add(p.id);
        world.magnet.collectPulse = 1;
        addBurst(world, p.x, p.y, '#FBBF24', 18, [95, 290]);
        addShockwave(world, p.x, p.y, '#FBBF24', 76, 2.8);
        if (world.status === 'PLAYING') {
          world.score += 50;
          world.comboCount += 1;
          world.comboTimer = 1.8;
          addFloatingText(world, p.x, p.y - 12, '+50', '#FDE68A', 1.25);
          soundEngine.playGoldCollect();
        }
      } else if (p.type === 'red' || p.type === 'purple') {
        if (world.status === 'MENU') {
          // In demo mode, bounce hazards away cleanly so demo looks fluid
          const bdx = p.x - mx || 1;
          const bdy = p.y - my || 1;
          const bdist = Math.hypot(bdx, bdy) || 1;
          p.vx = (bdx / bdist) * 260;
          p.vy = (bdy / bdist) * 260;
          addShockwave(world, mx, my, '#F43F5E', 55, 2);
        } else if (world.status === 'PLAYING' && world.magnet.invulnerableTimer <= 0 && !tookDamageThisFrame) {
          tookDamageThisFrame = true;
          collectedIds.add(p.id);
          world.lives = Math.max(0, world.lives - 1);
          world.magnet.invulnerableTimer = 1.25;
          world.comboCount = 0;
          world.screenShake = 11;

          const burstColor = p.type === 'purple' ? '#C084FC' : '#F43F5E';
          addBurst(world, p.x, p.y, burstColor, 20, [110, 310]);
          addShockwave(world, mx, my, '#F43F5E', 145, 3);
          addFloatingText(world, mx, my - 22, '-1 LIFE', '#FDA4AF', 1.15);
          soundEngine.playDamage();

          // Protective knockback impulse on nearby hazards so player gets a fair recovery window
          for (const other of world.particles) {
            if (other.id === p.id) continue;
            const odx = other.x - mx;
            const ody = other.y - my;
            const odist = Math.hypot(odx, ody);
            if (odist < 190 && odist > 0.1 && (other.type === 'red' || other.type === 'purple')) {
              const push = (1 - odist / 190) * 320;
              other.vx += (odx / odist) * push;
              other.vy += (ody / odist) * push;
            }
          }

          if (world.lives <= 0) {
            if (world.score > world.bestScore) {
              world.bestScore = world.score;
              world.isNewBest = true;
              saveBestScore(world.bestScore);
            }
            triggerGameOverScatter(world);
            return;
          }
        }
      }
    }
  }

  // Light particle-particle separation so clusters don't stack on identical pixels
  const count = world.particles.length;
  for (let i = 0; i < count; i++) {
    const a = world.particles[i];
    if (collectedIds.has(a.id)) continue;
    for (let j = i + 1; j < count; j++) {
      const b = world.particles[j];
      if (collectedIds.has(b.id)) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minDist = a.radius + b.radius + 2;
      const distSq = dx * dx + dy * dy;
      if (distSq > 0.0001 && distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        const overlap = (minDist - dist) * 0.35;
        const nx = dx / dist;
        const ny = dy / dist;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
      }
    }
  }

  if (collectedIds.size > 0) {
    world.particles = world.particles.filter((p) => !collectedIds.has(p.id));
  }

  // Update best score live during play
  if (world.status === 'PLAYING' && world.score > world.bestScore) {
    world.bestScore = world.score;
    world.isNewBest = true;
    saveBestScore(world.bestScore);
  }

  if (anyRedDanger && world.magnet.invulnerableTimer <= 0) {
    soundEngine.playDangerWarning();
  }

  updateEffects(world, dt);
}

function updateEffects(world: SimulationWorld, dt: number): void {
  for (let i = world.bursts.length - 1; i >= 0; i--) {
    const b = world.bursts[i];
    b.life -= dt;
    if (b.life <= 0) {
      world.bursts.splice(i, 1);
      continue;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const damp = Math.pow(0.92, dt * 60);
    b.vx *= damp;
    b.vy *= damp;
    b.alpha = b.life / b.maxLife;
  }

  for (let i = world.shockwaves.length - 1; i >= 0; i--) {
    const sw = world.shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 9.5);
    sw.alpha -= dt * 2.1;
    if (sw.alpha <= 0.02) {
      world.shockwaves.splice(i, 1);
    }
  }

  for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
    const ft = world.floatingTexts[i];
    ft.life -= dt;
    if (ft.life <= 0) {
      world.floatingTexts.splice(i, 1);
      continue;
    }
    ft.y += ft.vy * dt;
    ft.vy *= Math.pow(0.95, dt * 60);
    ft.alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
  }
}
