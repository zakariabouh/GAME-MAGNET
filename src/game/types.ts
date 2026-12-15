export type GameStatus = 'MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type MagneticMode = 'attract' | 'repel';

export type ParticleType = 'blue' | 'red' | 'gold' | 'purple';

export type SpecialEventType =
  | 'gravity_burst'
  | 'magnetic_reversal'
  | 'particle_storm'
  | 'speed_surge'
  | 'chaos_mode';

export interface TrailPoint {
  x: number;
  y: number;
}

export interface Particle {
  id: number;
  type: ParticleType;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  baseSpeed: number;
  angle: number;
  spin: number;
  trail: TrailPoint[];
  // Chaos / special behaviors
  chaosTimer: number;
  chaosFlipped: boolean;
  polarityFlash: number;
  pulsePhase: number;
  nearDanger: boolean;
  spawnAge: number;
}

export interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  scale: number;
}

export interface StarDot {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
  phase: number;
  driftX: number;
  driftY: number;
}

export interface ActiveSpecialEvent {
  type: SpecialEventType;
  label: string;
  description: string;
  timeLeft: number;
  duration: number;
}

export interface PendingEventWarning {
  type: SpecialEventType;
  label: string;
  timeLeft: number;
  duration: number;
}

export interface MagnetState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  coreRadius: number;
  fieldRadius: number;
  selectedMode: MagneticMode;
  effectiveMode: MagneticMode;
  isPointerDown: boolean;
  mouseOverride: MagneticMode | null;
  inputSource: 'mouse' | 'touch';
  invulnerableTimer: number;
  pulsePhase: number;
  collectPulse: number;
  switchPulse: number;
}

export interface GameHUDState {
  score: number;
  bestScore: number;
  level: number;
  lives: number;
  maxLives: number;
  elapsedTime: number;
  selectedMode: MagneticMode;
  effectiveMode: MagneticMode;
  isReversed: boolean;
  activeEvent: ActiveSpecialEvent | null;
  pendingWarning: PendingEventWarning | null;
  isTouchDevice: boolean;
  isNewBest: boolean;
  comboCount: number;
}

export interface SimulationWorld {
  width: number;
  height: number;
  status: GameStatus;
  magnet: MagnetState;
  particles: Particle[];
  bursts: BurstParticle[];
  shockwaves: ShockwaveRing[];
  floatingTexts: FloatingText[];
  stars: StarDot[];
  score: number;
  bestScore: number;
  isNewBest: boolean;
  lives: number;
  maxLives: number;
  level: number;
  elapsedTime: number;
  nextId: number;
  spawnAccumulator: number;
  goldTimer: number;
  nextDifficultyTime: number;
  nextEventTime: number;
  lastEventType: SpecialEventType | null;
  activeEvent: ActiveSpecialEvent | null;
  pendingWarning: PendingEventWarning | null;
  screenShake: number;
  dangerAudioCooldown: number;
  comboCount: number;
  comboTimer: number;
  demoTime: number;
  gameOverTimer: number;
}
