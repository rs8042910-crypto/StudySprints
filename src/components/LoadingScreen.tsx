import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface LoadingScreenProps {
  studentName?: string;
  sessionCount?: number;
  examCount?: number;
  weeklyGoalHours?: number;
  todayMinutes?: number;
  weakestSubject?: string | null;
  themeLabel?: string;
  onComplete?: () => void;
}

interface NeuralPath {
  p0: [number, number];
  p1: [number, number];
  p2: [number, number];
  color: string;
  speed: number;
  offset: number;
  width: number;
}

interface Shockwave {
  x: number;
  y: number;
  bornAt: number;
  color: string;
}

interface BurstSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  bornAt: number;
  color: string;
  size: number;
}

// 16 normalized (0..1) Bezier splines calibrated to the neural root branches in image_1bc8e39d.png
const NEURAL_PATHS: NeuralPath[] = [
  // Left neural root branches
  { p0: [0.5, 0.42], p1: [0.41, 0.38], p2: [0.30, 0.32], color: '#67E8F9', speed: 0.62, offset: 0.0, width: 2.4 },
  { p0: [0.5, 0.42], p1: [0.38, 0.43], p2: [0.27, 0.44], color: '#60A5FA', speed: 0.50, offset: 0.25, width: 2.2 },
  { p0: [0.5, 0.44], p1: [0.39, 0.49], p2: [0.28, 0.57], color: '#A78BFA', speed: 0.56, offset: 0.5, width: 2.3 },
  { p0: [0.40, 0.39], p1: [0.34, 0.34], p2: [0.33, 0.27], color: '#38BDF8', speed: 0.72, offset: 0.12, width: 1.8 },
  { p0: [0.37, 0.48], p1: [0.31, 0.52], p2: [0.26, 0.50], color: '#C084FC', speed: 0.68, offset: 0.65, width: 1.8 },

  // Right neural root branches
  { p0: [0.5, 0.42], p1: [0.59, 0.38], p2: [0.70, 0.32], color: '#67E8F9', speed: 0.64, offset: 0.14, width: 2.4 },
  { p0: [0.5, 0.42], p1: [0.62, 0.43], p2: [0.73, 0.44], color: '#60A5FA', speed: 0.52, offset: 0.4, width: 2.2 },
  { p0: [0.5, 0.44], p1: [0.61, 0.49], p2: [0.72, 0.57], color: '#C084FC', speed: 0.58, offset: 0.72, width: 2.3 },
  { p0: [0.60, 0.39], p1: [0.66, 0.34], p2: [0.67, 0.27], color: '#38BDF8', speed: 0.74, offset: 0.36, width: 1.8 },
  { p0: [0.63, 0.48], p1: [0.69, 0.52], p2: [0.74, 0.50], color: '#818CF8', speed: 0.66, offset: 0.88, width: 1.8 },

  // Lower neural root network
  { p0: [0.5, 0.46], p1: [0.43, 0.58], p2: [0.37, 0.69], color: '#38BDF8', speed: 0.54, offset: 0.33, width: 2.2 },
  { p0: [0.5, 0.46], p1: [0.57, 0.58], p2: [0.63, 0.69], color: '#818CF8', speed: 0.57, offset: 0.62, width: 2.2 },
  { p0: [0.5, 0.47], p1: [0.48, 0.61], p2: [0.46, 0.73], color: '#93C5FD', speed: 0.48, offset: 0.85, width: 2.0 },
  { p0: [0.5, 0.47], p1: [0.52, 0.61], p2: [0.55, 0.73], color: '#67E8F9', speed: 0.53, offset: 0.19, width: 2.0 },
  { p0: [0.46, 0.59], p1: [0.42, 0.65], p2: [0.40, 0.71], color: '#A78BFA', speed: 0.69, offset: 0.47, width: 1.7 },
  { p0: [0.54, 0.59], p1: [0.58, 0.65], p2: [0.60, 0.71], color: '#67E8F9', speed: 0.71, offset: 0.77, width: 1.7 },
];

function evalQuadBezier(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
): [number, number] {
  const u = 1 - t;
  return [
    u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
    u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
  ];
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  studentName = 'Riya',
  sessionCount = 0,
  examCount = 0,
  weeklyGoalHours = 10,
  todayMinutes = 0,
  weakestSubject = null,
  themeLabel = 'Midnight',
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [pulseCount, setPulseCount] = useState(0);

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0.5,
    y: 0.285,
    active: false,
  });
  const shockwavesRef = useRef<Shockwave[]>([]);
  const burstSparksRef = useRef<BurstSpark[]>([]);
  const progressRef = useRef(0);
  const completedRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const finishTimerRef = useRef<number | null>(null);

  const finishLoading = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setProgress(100);
    setFadingOut(true);
    finishTimerRef.current = window.setTimeout(() => {
      onComplete?.();
    }, 320);
  }, [onComplete]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setProgress(100);
      const t = window.setTimeout(() => finishLoading(), 350);
      return () => window.clearTimeout(t);
    }

    const totalDuration = 3800;
    const startTime = performance.now();

    // Ambient full-viewport drifting cosmic constellation nodes
    const stars = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 73 + 19) % 100) / 100,
      y: ((i * 41 + 11) % 100) / 100,
      vx: ((i % 5) - 2) * 0.007,
      vy: (((i * 3) % 5) - 2) * 0.005,
      r: 1.0 + (i % 3) * 0.6,
      hue: i % 3 === 0 ? '#67E8F9' : i % 3 === 1 ? '#818CF8' : '#C084FC',
    }));

    // 64 3D parametric torus filament particles orbiting the central ring (50%, 28.5%)
    const torusParticles = Array.from({ length: 64 }, (_, i) => ({
      u0: (i / 64) * Math.PI * 2,
      v0: ((i * 7) % 19) * ((Math.PI * 2) / 19),
      uSpeed: 0.95 + (i % 4) * 0.25,
      vSpeed: 2.3 + (i % 5) * 0.45,
      size: 1.1 + (i % 3) * 0.65,
      color: i % 3 === 0 ? '#67E8F9' : i % 3 === 1 ? '#93C5FD' : '#C4B5FD',
    }));

    // 28 floating luminous energy sparks rising from the neural roots
    const floatingMotes = Array.from({ length: 28 }, (_, i) => ({
      x0: 0.24 + ((i * 19) % 52) / 100,
      y0: 0.22 + ((i * 13) % 48) / 100,
      riseSpeed: 0.028 + (i % 4) * 0.011,
      swayFreq: 1.4 + (i % 3) * 0.5,
      size: 1.1 + (i % 3) * 0.55,
      color: i % 3 === 0 ? '#67E8F9' : i % 3 === 1 ? '#A78BFA' : '#93C5FD',
    }));

    const drawBackdrop = (elapsedSec: number) => {
      const canvas = bgCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const positions = stars.map((n) => ({
        px: ((n.x + n.vx * elapsedSec + 10) % 1) * w,
        py: ((n.y + n.vy * elapsedSec + 10) % 1) * h,
        r: n.r,
        hue: n.hue,
      }));

      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const dx = positions[i].px - positions[j].px;
          const dy = positions[i].py - positions[j].py;
          const distSq = dx * dx + dy * dy;
          if (distSq < 15500) {
            const alpha = (1 - distSq / 15500) * 0.18;
            ctx.beginPath();
            ctx.moveTo(positions[i].px, positions[i].py);
            ctx.lineTo(positions[j].px, positions[j].py);
            ctx.strokeStyle = `rgba(129, 140, 248, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
        }
      }

      for (const p of positions) {
        ctx.beginPath();
        ctx.arc(p.px, p.py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.hue;
        ctx.globalAlpha = 0.56;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const drawStage = (elapsedSec: number) => {
      const canvas = stageCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      // Center of the glowing torus ring in image_1bc8e39d.png
      const torusX = w * 0.5;
      const torusY = h * 0.285;
      const majorR = w * 0.088;
      const minorR = w * 0.024;
      const pct = progressRef.current;
      const frac = pct / 100;

      // 1. Volumetric Rotating Cosmic Light Rays behind the torus
      ctx.save();
      ctx.translate(torusX, torusY);
      ctx.rotate(elapsedSec * 0.22);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        const rayGrad = ctx.createLinearGradient(0, 0, w * 0.22, 0);
        rayGrad.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
        rayGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(w * 0.22, -20);
        ctx.lineTo(w * 0.22, 20);
        ctx.lineTo(0, 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 2. Live Harmonic Equalizer Ticks encircling the torus
      const tickCount = 52;
      const ringBaseR = majorR + minorR + w * 0.01;
      for (let i = 0; i < tickCount; i++) {
        const theta = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
        const lit = i / tickCount <= frac;
        const wave = Math.sin(elapsedSec * 5.0 + i * 0.5) * 0.5 + 0.5;
        const tickLen = (lit ? 4.5 : 2.0) + wave * (lit ? 6.2 : 2.4);

        const x1 = torusX + Math.cos(theta) * ringBaseR;
        const y1 = torusY + Math.sin(theta) * ringBaseR;
        const x2 = torusX + Math.cos(theta) * (ringBaseR + tickLen);
        const y2 = torusY + Math.sin(theta) * (ringBaseR + tickLen);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = lit
          ? 'rgba(103, 232, 249, 0.92)'
          : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = lit ? 1.8 : 1.05;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 3. 3D Parametric Torus Filaments swirling inside & around the torus ring
      const tiltAngle = Math.sin(elapsedSec * 0.8) * 0.22;
      const cosTilt = Math.cos(tiltAngle);
      const sinTilt = Math.sin(tiltAngle);

      for (const tp of torusParticles) {
        const u = tp.u0 + elapsedSec * tp.uSpeed;
        const v = tp.v0 + elapsedSec * tp.vSpeed;

        const rx = (majorR + minorR * Math.cos(v)) * Math.cos(u);
        const ry = (majorR + minorR * Math.cos(v)) * Math.sin(u);
        const rz = minorR * Math.sin(v);

        const yRot = ry * cosTilt - rz * sinTilt;
        const zRot = ry * sinTilt + rz * cosTilt;
        const depthScale = 1 + zRot / (majorR * 4.5);

        let px = torusX + rx * depthScale;
        let py = torusY + yRot * depthScale;

        if (pointerRef.current.active) {
          const mx = pointerRef.current.x * w;
          const my = pointerRef.current.y * h;
          const dx = mx - px;
          const dy = my - py;
          const dist = Math.hypot(dx, dy);
          if (dist < w * 0.22 && dist > 1) {
            const pull = (1 - dist / (w * 0.22)) * 9;
            px += (dx / dist) * pull;
            py += (dy / dist) * pull;
          }
        }

        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.8, tp.size * depthScale), 0, Math.PI * 2);
        ctx.fillStyle = tp.color;
        ctx.shadowColor = tp.color;
        ctx.shadowBlur = 9;
        ctx.globalAlpha = Math.max(0.35, Math.min(1, 0.55 + zRot / (minorR * 2)));
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Floating luminous motes rising gently from the neural branches
      for (const mote of floatingMotes) {
        const yFrac = (mote.y0 - elapsedSec * mote.riseSpeed + 10) % 0.7;
        const xFrac =
          mote.x0 + Math.sin(elapsedSec * mote.swayFreq + mote.y0 * 12) * 0.012;
        const fade = Math.sin((yFrac / 0.7) * Math.PI);

        ctx.beginPath();
        ctx.arc(xFrac * w, yFrac * h, mote.size, 0, Math.PI * 2);
        ctx.fillStyle = mote.color;
        ctx.shadowColor = mote.color;
        ctx.shadowBlur = 8;
        ctx.globalAlpha = Math.max(0, fade * 0.72);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 5. 16 Live Electrical Neural Impulses racing along the Bezier root branches
      const clickBoost = shockwavesRef.current.some(
        (sw) => elapsedSec - sw.bornAt < 1.0,
      )
        ? 1.55
        : 1;

      for (const path of NEURAL_PATHS) {
        const t = (elapsedSec * path.speed * clickBoost + path.offset) % 1;
        const [nx, ny] = evalQuadBezier(t, path.p0, path.p1, path.p2);
        const [tx, ty] = evalQuadBezier(Math.max(0, t - 0.13), path.p0, path.p1, path.p2);

        const x = nx * w;
        const y = ny * h;
        const prevX = tx * w;
        const prevY = ty * h;

        const grad = ctx.createLinearGradient(prevX, prevY, x, y);
        grad.addColorStop(0, 'rgba(99, 102, 241, 0)');
        grad.addColorStop(1, path.color);

        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = path.width;
        ctx.lineCap = 'round';
        ctx.shadowColor = path.color;
        ctx.shadowBlur = 11;
        ctx.stroke();

        // White-hot synaptic pulse head
        ctx.beginPath();
        ctx.arc(x, y, path.width + 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = path.color;
        ctx.shadowBlur = 15;
        ctx.fill();

        // Synaptic flash when pulse reaches branch tip
        if (t > 0.86) {
          const burstAlpha = (1 - (t - 0.86) / 0.14) * 0.72;
          ctx.beginPath();
          ctx.arc(
            path.p2[0] * w,
            path.p2[1] * h,
            7.5 * (1 - burstAlpha * 0.35),
            0,
            Math.PI * 2,
          );
          ctx.fillStyle = `rgba(103, 232, 249, ${burstAlpha.toFixed(2)})`;
          ctx.fill();
        }
      }

      // 6. Interactive Click/Tap Shockwave Ripples + Particle Bursts
      const nowSec = performance.now() / 1000;
      shockwavesRef.current = shockwavesRef.current.filter(
        (sw) => nowSec - sw.bornAt < 1.15,
      );
      for (const sw of shockwavesRef.current) {
        const age = nowSec - sw.bornAt;
        const swFrac = age / 1.15;
        const radius = 10 + swFrac * (w * 0.34);
        const alpha = (1 - swFrac) * 0.85;

        ctx.beginPath();
        ctx.arc(sw.x * w, sw.y * h, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 2.4 * (1 - swFrac * 0.6);
        ctx.shadowColor = sw.color;
        ctx.shadowBlur = 14;
        ctx.stroke();
      }

      burstSparksRef.current = burstSparksRef.current.filter(
        (sp) => nowSec - sp.bornAt < 0.9,
      );
      for (const sp of burstSparksRef.current) {
        const age = nowSec - sp.bornAt;
        const life = 1 - age / 0.9;
        const sx = (sp.x + sp.vx * age) * w;
        const sy = (sp.y + sp.vy * age) * h;

        ctx.beginPath();
        ctx.arc(sx, sy, sp.size * life, 0, Math.PI * 2);
        ctx.fillStyle = sp.color;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 10;
        ctx.globalAlpha = life;
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 7. Interactive Cursor Glow
      if (pointerRef.current.active) {
        const mx = pointerRef.current.x * w;
        const my = pointerRef.current.y * h;
        const glow = ctx.createRadialGradient(mx, my, 2, mx, my, w * 0.13);
        glow.addColorStop(0, 'rgba(103, 232, 249, 0.26)');
        glow.addColorStop(1, 'rgba(103, 232, 249, 0)');
        ctx.shadowBlur = 0;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, w * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTime;
      const elapsedSec = elapsed / 1000;
      const raw = Math.min(1, elapsed / totalDuration);
      const eased =
        raw < 0.5
          ? 4 * raw * raw * raw
          : 1 - Math.pow(-2 * raw + 2, 3) / 2;

      const pct = Math.min(100, Math.round(eased * 100));
      progressRef.current = pct;
      setProgress(pct);

      drawBackdrop(elapsedSec);
      drawStage(elapsedSec);

      if (raw < 1) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        finishTimerRef.current = window.setTimeout(() => {
          finishLoading();
        }, 300);
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishLoading();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
      if (finishTimerRef.current !== null) {
        window.clearTimeout(finishTimerRef.current);
      }
    };
  }, [finishLoading]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    pointerRef.current = { x: nx, y: ny, active: true };
    setTilt({
      x: Number(((ny - 0.5) * -4.5).toFixed(2)),
      y: Number(((nx - 0.5) * 5.5).toFixed(2)),
    });
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const bornAt = performance.now() / 1000;

    shockwavesRef.current.push({
      x: nx,
      y: ny,
      bornAt,
      color: '#67E8F9',
    });

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = 0.08 + Math.random() * 0.14;
      burstSparksRef.current.push({
        x: nx,
        y: ny,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 1.4,
        bornAt,
        color: i % 2 === 0 ? '#67E8F9' : '#C084FC',
        size: 1.8 + Math.random() * 2.2,
      });
    }

    setPulseCount((c) => c + 1);
  };

  const resetTilt = () => {
    pointerRef.current.active = false;
    setTilt({ x: 0, y: 0 });
  };

  const initSteps = [
    {
      label: `Synced ${sessionCount} study session${sessionCount === 1 ? '' : 's'} (${todayMinutes}m today)`,
      arcLabel: 'DECODING LEARNING PATTERNS...',
      threshold: 28,
    },
    {
      label: weakestSubject
        ? `Analyzed ${examCount} exams · Focus: ${weakestSubject}`
        : `Checked ${examCount} exam countdown${examCount === 1 ? '' : 's'}`,
      arcLabel: 'OPTIMIZING STUDY PERFORMANCE...',
      threshold: 58,
    },
    {
      label: `Calibrated ${weeklyGoalHours}h weekly focus engine`,
      arcLabel: 'SYNCING FOCUS MODULE...',
      threshold: 85,
    },
    {
      label: `Ready: ${themeLabel} workspace for ${studentName}`,
      arcLabel: `PERSONALIZED FOR ${studentName.toUpperCase()}`,
      threshold: 100,
    },
  ];

  const activeStep =
    initSteps.find((s) => progress < s.threshold) ??
    initSteps[initSteps.length - 1];

  const ringCircumference = 2 * Math.PI * 108;
  const ringOffset = ringCircumference * (1 - progress / 100);

  return (
    <div
      role="status"
      aria-label="Loading StudySprint"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#080514] text-slate-100 px-4 py-4 overflow-hidden transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Full-viewport live drifting constellation backdrop */}
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full"
      />

      {/* Dynamic radial cosmic glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: 0.45 + (progress / 100) * 0.5,
          background:
            'radial-gradient(circle at 50% 40%, rgba(91, 108, 249, 0.34) 0%, rgba(168, 85, 247, 0.16) 34%, rgba(8, 5, 20, 0) 70%)',
        }}
      />

      {/* Interactive 16:9 Live Neural Hologram Stage */}
      <div
        onPointerMove={handlePointerMove}
        onPointerLeave={resetTilt}
        onClick={handleStageClick}
        title="Move cursor or click to emit neural pulse"
        className="relative w-full max-w-[780px] aspect-[16/9] flex items-center justify-center select-none cursor-crosshair transition-transform duration-150 ease-out"
        style={{
          transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        }}
      >
        <div className="relative w-full h-full overflow-hidden rounded-3xl">
          {!imageError ? (
            <img
              src="/assets/aistudio/image_1bc8e39d.png"
              alt="StudySprint Smart Study Planner"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover animate-core-breath pointer-events-none"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 bg-[#100B26]">
              <div className="w-28 h-28 rounded-full border-4 border-indigo-400/70 shadow-[0_0_45px_rgba(99,102,241,0.55)]" />
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white">StudySprint</h2>
                <p className="text-xs text-indigo-200">Smart Study Planner</p>
              </div>
            </div>
          )}

          {/* Tight radial mask keeping torus, inner neural roots, and StudySprint title bright while fading distorted perimeter text */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 36% 41% at 50% 45%, rgba(8,5,20,0) 48%, rgba(8,5,20,0.82) 72%, rgba(8,5,20,0.99) 90%)',
            }}
          />
        </div>

        {/* Live 60fps HTML5 Canvas: volumetric rays, harmonic ticks, 3D torus particles, 16 neural impulses & spark bursts */}
        <canvas
          ref={stageCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />

        {/* Expanding neural shockwave ripples */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[45%] w-[48%] aspect-square rounded-full border border-cyan-400/35 animate-neural-ripple"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[45%] w-[48%] aspect-square rounded-full border border-violet-400/30 animate-neural-ripple"
          style={{ animationDelay: '1.3s' }}
        />

        {/* Pulsing luminous aura over the torus */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[28.5%] -translate-x-1/2 -translate-y-1/2 w-[34%] aspect-square rounded-full animate-pulse-aura"
          style={{
            background:
              'radial-gradient(circle, rgba(96, 165, 250, 0.34) 0%, rgba(139, 92, 246, 0.16) 55%, rgba(8, 5, 20, 0) 76%)',
          }}
        />

        {/* Live orbital rings + real-time 0->100% SVG progress gauge around the torus */}
        <svg
          aria-hidden="true"
          viewBox="0 0 240 240"
          className="pointer-events-none absolute left-1/2 top-[28.5%] -translate-x-1/2 -translate-y-1/2 w-[35%] max-w-[250px] aspect-square overflow-visible"
        >
          <defs>
            <linearGradient id="liveRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="50%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#C084FC" />
            </linearGradient>
          </defs>

          <circle
            cx="120"
            cy="120"
            r="108"
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="2"
          />
          <circle
            cx="120"
            cy="120"
            r="108"
            fill="none"
            stroke="url(#liveRingGrad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            transform="rotate(-90 120 120)"
          />

          <g className="animate-orbit-slow" style={{ transformOrigin: '120px 120px' }}>
            <circle
              cx="120"
              cy="120"
              r="95"
              fill="none"
              stroke="rgba(147, 197, 253, 0.55)"
              strokeWidth="1.25"
              strokeDasharray="52 145 24 125"
              strokeLinecap="round"
            />
            <circle cx="215" cy="120" r="3.2" fill="#93C5FD" />
            <circle cx="52" cy="52" r="2.3" fill="#C4B5FD" />
          </g>

          <g className="animate-orbit-reverse" style={{ transformOrigin: '120px 120px' }}>
            <circle
              cx="120"
              cy="120"
              r="80"
              fill="none"
              stroke="rgba(167, 139, 250, 0.48)"
              strokeWidth="1.15"
              strokeDasharray="36 88 18 102"
              strokeLinecap="round"
            />
            <circle cx="120" cy="40" r="2.8" fill="#67E8F9" />
          </g>
        </svg>

        {/* Crisp live curved SVG status arcs illuminating around the perimeter */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 450"
          className="pointer-events-none absolute inset-0 w-full h-full hidden sm:block"
        >
          <defs>
            <path id="arcTopLeft" d="M 145,195 A 265,165 0 0,1 355,68" />
            <path id="arcTopRight" d="M 445,68 A 265,165 0 0,1 655,195" />
            <path id="arcBottomLeft" d="M 145,265 A 265,165 0 0,0 355,392" />
            <path id="arcBottomRight" d="M 445,392 A 265,165 0 0,0 655,265" />
          </defs>

          <text
            className="text-[11px] font-semibold tracking-[0.14em] transition-opacity duration-300"
            fill={progress >= 28 ? '#67E8F9' : '#A5B4FC'}
            opacity={progress >= 5 ? 0.94 : 0.32}
          >
            <textPath href="#arcTopLeft" startOffset="50%" textAnchor="middle">
              {initSteps[0].arcLabel}
            </textPath>
          </text>

          <text
            className="text-[11px] font-semibold tracking-[0.14em] transition-opacity duration-300"
            fill={progress >= 58 ? '#67E8F9' : '#A5B4FC'}
            opacity={progress >= 28 ? 0.94 : 0.28}
          >
            <textPath href="#arcTopRight" startOffset="50%" textAnchor="middle">
              {initSteps[1].arcLabel}
            </textPath>
          </text>

          <text
            className="text-[11px] font-semibold tracking-[0.14em] transition-opacity duration-300"
            fill={progress >= 85 ? '#67E8F9' : '#A5B4FC'}
            opacity={progress >= 58 ? 0.94 : 0.26}
          >
            <textPath href="#arcBottomLeft" startOffset="50%" textAnchor="middle">
              {initSteps[2].arcLabel}
            </textPath>
          </text>

          <text
            className="text-[11px] font-semibold tracking-[0.14em] transition-opacity duration-300"
            fill={progress >= 100 ? '#34D399' : '#A5B4FC'}
            opacity={progress >= 85 ? 0.96 : 0.24}
          >
            <textPath href="#arcBottomRight" startOffset="50%" textAnchor="middle">
              {initSteps[3].arcLabel}
            </textPath>
          </text>
        </svg>
      </div>

      {/* Clean, minimalist live progress indicator & Enter button (checklist boxes removed as requested) */}
      <div className="relative z-10 w-full max-w-md -mt-1 space-y-3">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-indigo-100 font-medium truncate">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">{activeStep.label}</span>
          </span>
          <span className="font-mono-tabular font-bold text-cyan-300 shrink-0">
            {progress}%
          </span>
        </div>

        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden p-[1px]">
          <div
            className="h-full rounded-full transition-[width] duration-75 ease-linear"
            style={{
              width: `${progress}%`,
              background:
                'linear-gradient(90deg, #38BDF8 0%, #6366F1 52%, #A855F7 100%)',
              boxShadow: '0 0 14px rgba(99, 102, 241, 0.85)',
            }}
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <span className="text-[11px] text-slate-400 hidden sm:inline">
            Click anywhere to emit neural pulse{pulseCount > 0 ? ` · ${pulseCount} bursts` : ''}
          </span>
          <button
            type="button"
            onClick={finishLoading}
            className="mx-auto sm:mx-0 min-h-[36px] px-4 py-1.5 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/15 rounded-xl transition-colors inline-flex items-center gap-1.5"
          >
            <span>Enter StudySprint</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
