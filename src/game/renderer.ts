import { Particle, SimulationWorld } from './types';

interface ParticleColors {
  core: string;
  mid: string;
  glow: string;
  trail: string;
}

const PARTICLE_PALETTE: Record<Particle['type'], ParticleColors> = {
  blue: {
    core: '#E0F2FE',
    mid: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.34)',
    trail: 'rgba(56, 189, 248, 0.5)',
  },
  red: {
    core: '#FFE4E6',
    mid: '#F43F5E',
    glow: 'rgba(244, 63, 94, 0.38)',
    trail: 'rgba(244, 63, 94, 0.52)',
  },
  gold: {
    core: '#FEF9C3',
    mid: '#FBBF24',
    glow: 'rgba(251, 191, 36, 0.42)',
    trail: 'rgba(251, 191, 36, 0.58)',
  },
  purple: {
    core: '#F3E8FF',
    mid: '#A855F7',
    glow: 'rgba(168, 85, 247, 0.4)',
    trail: 'rgba(192, 132, 252, 0.55)',
  },
};

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: SimulationWorld,
  dpr: number
): void {
  const { width, height } = world;
  if (width <= 0 || height <= 0) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Subtle screen shake offset on damage or gravity burst
  if (world.screenShake > 0.1) {
    const sx = (Math.random() - 0.5) * world.screenShake;
    const sy = (Math.random() - 0.5) * world.screenShake;
    ctx.translate(sx, sy);
  }

  // 1. Deep dark navy-black background gradient
  const bgGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    0,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78
  );
  bgGrad.addColorStop(0, '#091124');
  bgGrad.addColorStop(0.55, '#050915');
  bgGrad.addColorStop(1, '#02040A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-16, -16, width + 32, height + 32);

  // 2. Subtle geometric background grid
  drawSubtleGrid(ctx, world);

  // 3. Drifting ambient stars
  drawStarfield(ctx, world);

  // 4. Gravity Burst central singularity visual
  if (world.activeEvent?.type === 'gravity_burst') {
    drawGravitySingularity(ctx, world);
  }

  // 5. Magnetic field waves & aura around cursor
  if (world.status !== 'GAME_OVER') {
    drawMagneticField(ctx, world);
  }

  // 6. Shockwaves (additive glow)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sw of world.shockwaves) {
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = sw.lineWidth;
    ctx.stroke();
  }
  ctx.restore();

  // 7. Particle trails & luminous bodies
  drawParticles(ctx, world);

  // 8. Burst sparks
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of world.bursts) {
    ctx.globalAlpha = Math.max(0, b.alpha);
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 9. Magnet core (drawn above trails for crisp focal anchor)
  if (world.status !== 'GAME_OVER') {
    drawMagnetCore(ctx, world);
  }

  // 10. Floating score/life popups
  drawFloatingTexts(ctx, world);

  ctx.restore();
}

function drawSubtleGrid(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  const { width, height, magnet } = world;
  const spacing = 56;
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
  ctx.lineWidth = 1;

  ctx.beginPath();
  for (let x = (width % spacing) * 0.5; x < width; x += spacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = (height % spacing) * 0.5; y < height; y += spacing) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  // Faint magnetic highlight on grid intersections near cursor
  if (world.status !== 'GAME_OVER') {
    const isAttract = magnet.effectiveMode === 'attract';
    const dotColor = isAttract ? '56, 189, 248' : '244, 63, 94';
    const maxR = magnet.fieldRadius * 0.85;
    const startX = (width % spacing) * 0.5;
    const startY = (height % spacing) * 0.5;

    for (let x = startX; x < width; x += spacing) {
      if (Math.abs(x - magnet.x) > maxR) continue;
      for (let y = startY; y < height; y += spacing) {
        const d = Math.hypot(x - magnet.x, y - magnet.y);
        if (d < maxR) {
          const strength = (1 - d / maxR) * 0.35;
          ctx.fillStyle = `rgba(${dotColor}, ${strength.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.restore();
}

function drawStarfield(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  ctx.save();
  for (const s of world.stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(s.phase);
    ctx.fillStyle = `rgba(226, 232, 240, ${(s.alpha * twinkle).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGravitySingularity(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  const cx = world.width / 2;
  const cy = world.height / 2;
  const t = world.elapsedTime;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 130);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
  grad.addColorStop(0.45, 'rgba(14, 165, 233, 0.14)');
  grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 130, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 3; i++) {
    const phase = ((t * 0.9 + i / 3) % 1);
    const r = (1 - phase) * 115 + 10;
    ctx.strokeStyle = `rgba(125, 211, 252, ${(phase * 0.55).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMagneticField(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  const { magnet } = world;
  const { x, y, fieldRadius, effectiveMode, pulsePhase, inputSource, isPointerDown } = magnet;

  const isAttract = effectiveMode === 'attract';
  const isStandbyTouch = world.status === 'PLAYING' && inputSource === 'touch' && !isPointerDown;
  const intensity = isStandbyTouch ? 0.35 : magnet.mouseOverride ? 1.15 : 0.92;

  ctx.save();

  // Outer ambient magnetic glow
  const outerGrad = ctx.createRadialGradient(x, y, magnet.coreRadius, x, y, fieldRadius);
  if (isAttract) {
    outerGrad.addColorStop(0, `rgba(56, 189, 248, ${(0.16 * intensity).toFixed(3)})`);
    outerGrad.addColorStop(0.5, `rgba(14, 165, 233, ${(0.06 * intensity).toFixed(3)})`);
    outerGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
  } else {
    outerGrad.addColorStop(0, `rgba(244, 63, 94, ${(0.18 * intensity).toFixed(3)})`);
    outerGrad.addColorStop(0.5, `rgba(168, 85, 247, ${(0.08 * intensity).toFixed(3)})`);
    outerGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
  }
  ctx.fillStyle = outerGrad;
  ctx.beginPath();
  ctx.arc(x, y, fieldRadius, 0, Math.PI * 2);
  ctx.fill();

  // Outer boundary dashed ring
  ctx.beginPath();
  ctx.setLineDash([6, 10]);
  ctx.lineDashOffset = isAttract ? -pulsePhase * 12 : pulsePhase * 12;
  ctx.arc(x, y, fieldRadius * 0.96, 0, Math.PI * 2);
  ctx.strokeStyle = isAttract
    ? `rgba(56, 189, 248, ${(0.16 * intensity).toFixed(3)})`
    : `rgba(244, 63, 94, ${(0.2 * intensity).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  ctx.stroke();
  ctx.setLineDash([]);

  // Animated concentric energy waves: inward for attract, outward for repel
  ctx.globalCompositeOperation = 'lighter';
  const waveCount = 3;
  for (let i = 0; i < waveCount; i++) {
    const rawT = (pulsePhase * 0.34 + i / waveCount) % 1;
    const progress = isAttract ? 1 - rawT : rawT;
    const radius = magnet.coreRadius + 10 + progress * (fieldRadius * 0.88 - magnet.coreRadius);
    const fade = Math.sin(rawT * Math.PI);

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    if (isAttract) {
      ctx.strokeStyle = `rgba(56, 189, 248, ${(fade * 0.34 * intensity).toFixed(3)})`;
    } else {
      const mixColor = i % 2 === 0 ? '244, 63, 94' : '168, 85, 247';
      ctx.strokeStyle = `rgba(${mixColor}, ${(fade * 0.36 * intensity).toFixed(3)})`;
    }
    ctx.lineWidth = 1.6 + fade * 0.8;
    ctx.stroke();
  }

  // Mode switch ripple burst
  if (magnet.switchPulse > 0.01) {
    const swRadius = magnet.coreRadius + (1 - magnet.switchPulse) * fieldRadius * 0.55;
    ctx.beginPath();
    ctx.arc(x, y, swRadius, 0, Math.PI * 2);
    ctx.strokeStyle = isAttract
      ? `rgba(125, 211, 252, ${(magnet.switchPulse * 0.6).toFixed(3)})`
      : `rgba(251, 113, 133, ${(magnet.switchPulse * 0.6).toFixed(3)})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawMagnetCore(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  const { magnet } = world;
  const { x, y, coreRadius, effectiveMode, invulnerableTimer, collectPulse, pulsePhase } = magnet;
  const isAttract = effectiveMode === 'attract';

  // Blink during invulnerability grace period after taking damage
  if (invulnerableTimer > 0 && Math.floor(invulnerableTimer * 16) % 2 === 1 && world.status === 'PLAYING') {
    ctx.save();
    ctx.globalAlpha = 0.45;
    drawCoreGeometry(ctx, x, y, coreRadius, isAttract, collectPulse, pulsePhase, true);
    ctx.restore();
    return;
  }

  drawCoreGeometry(ctx, x, y, coreRadius, isAttract, collectPulse, pulsePhase, invulnerableTimer > 0);
}

function drawCoreGeometry(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  coreRadius: number,
  isAttract: boolean,
  collectPulse: number,
  pulsePhase: number,
  shielded: boolean
): void {
  ctx.save();
  const dynamicRadius = coreRadius + collectPulse * 4.5;

  // Inner luminous halo
  const halo = ctx.createRadialGradient(x, y, 2, x, y, dynamicRadius * 2.4);
  if (isAttract) {
    halo.addColorStop(0, 'rgba(224, 242, 254, 0.9)');
    halo.addColorStop(0.35, 'rgba(56, 189, 248, 0.5)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 228, 230, 0.9)');
    halo.addColorStop(0.35, 'rgba(244, 63, 94, 0.52)');
    halo.addColorStop(1, 'rgba(168, 85, 247, 0)');
  }

  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, dynamicRadius * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Rotating segmented orbital ring around core
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(isAttract ? -pulsePhase * 0.55 : pulsePhase * 0.75);
  ctx.strokeStyle = isAttract ? '#7DD3FC' : '#FDA4AF';
  ctx.lineWidth = 2;
  const arcSpan = Math.PI * 0.36;
  for (let i = 0; i < 3; i++) {
    const start = (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, dynamicRadius + 4, start, start + arcSpan);
    ctx.stroke();
  }
  ctx.restore();

  // Solid bright core center
  ctx.fillStyle = isAttract ? '#E0F2FE' : '#FFE4E6';
  ctx.beginPath();
  ctx.arc(x, y, dynamicRadius * 0.55, 0, Math.PI * 2);
  ctx.fill();

  // Crisp outer core stroke
  ctx.strokeStyle = isAttract ? '#38BDF8' : '#F43F5E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(x, y, dynamicRadius, 0, Math.PI * 2);
  ctx.stroke();

  if (shielded) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, dynamicRadius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  const mx = world.magnet.x;
  const my = world.magnet.y;

  // Draw tapered trails first with additive glow
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const p of world.particles) {
    const pal = PARTICLE_PALETTE[p.type];
    const trail = p.trail;
    if (trail.length >= 2) {
      for (let i = 1; i < trail.length; i++) {
        const t0 = trail[i - 1];
        const t1 = trail[i];
        const frac = i / trail.length;
        ctx.strokeStyle = pal.trail;
        ctx.globalAlpha = frac * 0.55;
        ctx.lineWidth = p.radius * frac * 1.15;
        ctx.beginPath();
        ctx.moveTo(t0.x, t0.y);
        ctx.lineTo(t1.x, t1.y);
        ctx.stroke();
      }
    }

    // Soft additive radial aura around each particle
    const glowR = p.radius * (p.type === 'gold' ? 3.2 : 2.6);
    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
    grad.addColorStop(0, pal.glow);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Draw crisp geometric particle cores on top
  ctx.save();
  for (const p of world.particles) {
    const pal = PARTICLE_PALETTE[p.type];
    const pulse = 1 + Math.sin(p.pulsePhase) * 0.08;
    const r = p.radius * pulse;

    if (p.type === 'blue') {
      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'red') {
      // Aggressive rotating 4-point spiked hazard diamond
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);

      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      const spikes = 4;
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const rad = i % 2 === 0 ? r * 1.28 : r * 0.68;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Danger proximity indicator ring + subtle line toward core
      if (p.nearDanger) {
        ctx.save();
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6 + Math.sin(p.pulsePhase * 2) * 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.setLineDash([3, 5]);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.restore();
      }
    } else if (p.type === 'gold') {
      // Radiant spinning golden star + orbital halo
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle * 0.8);

      ctx.strokeStyle = 'rgba(253, 224, 71, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 1.32 : r * 0.55;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.type === 'purple') {
      // Erratic chaos orb with twin tilted rings
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle * 1.4);

      ctx.strokeStyle = p.chaosFlipped ? '#F43F5E' : '#C084FC';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, r + 5, r * 0.65, 0.4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = pal.mid;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      if (p.polarityFlash > 0.05) {
        ctx.strokeStyle = `rgba(232, 121, 249, ${p.polarityFlash.toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, r + (1 - p.polarityFlash) * 18, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      if (p.nearDanger) {
        ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

function drawFloatingTexts(ctx: CanvasRenderingContext2D, world: SimulationWorld): void {
  if (world.floatingTexts.length === 0) return;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (const ft of world.floatingTexts) {
    const fontSize = Math.round(14 * ft.scale);
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();
}
