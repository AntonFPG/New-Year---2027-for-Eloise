import React, { useEffect, useRef, useState } from 'react';
import { Heart, Volume2, VolumeX } from 'lucide-react';
import { playBloomEnter, playBloomNote, unlockAudioContext } from '../utils/soundEffects';

interface BloomIntroProps {
  recipientName: string;
  senderName: string;
  sfxMuted: boolean;
  onToggleSfxMute: () => void;
  onContinue: () => void;
}

interface PixelCell {
  x: number;
  y: number;
  color: string;
  char: string;
  revealAt: number; // 0..1 progress threshold
  kind: 'stem' | 'petal' | 'center' | 'leaf';
  vx: number;
  vy: number;
}

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  charOffset: number;
}

const GLYPHS = ['*', '+', ':', '.', '#', 'o', 'x', '%', 'i', 'v'];

function buildBouquetCells(): PixelCell[] {
  const cells: PixelCell[] = [];
  const seen = new Set<string>();

  const pushCell = (
    gx: number,
    gy: number,
    color: string,
    revealAt: number,
    kind: PixelCell['kind'],
    seed: number
  ) => {
    const rx = Math.round(gx);
    const ry = Math.round(gy);
    const key = `${rx},${ry}`;
    if (seen.has(key) && kind === 'stem') return;
    seen.add(key);
    const char = GLYPHS[Math.abs(rx * 13 + ry * 7 + seed) % GLYPHS.length];
    const angle = ((rx * 17 + ry * 31) % 360) * (Math.PI / 180);
    cells.push({
      x: rx,
      y: ry,
      color,
      char,
      revealAt,
      kind,
      vx: Math.cos(angle) * (0.4 + ((Math.abs(rx + ry) % 10) / 14)),
      vy: -0.6 - ((Math.abs(rx * 3 + ry) % 10) / 10),
    });
  };

  // Distinct arched stems fanning outward like a real lily bouquet
  const stemTargets = [
    { tx: -23, ty: -14, curve: -10, palette: 'rose', scale: 0.95 },
    { tx: -13, ty: -27, curve: -6, palette: 'magenta', scale: 1.08 },
    { tx: 1, ty: -31, curve: 0, palette: 'rose', scale: 1.12 },
    { tx: 14, ty: -26, curve: 6, palette: 'magenta', scale: 1.06 },
    { tx: 24, ty: -13, curve: 11, palette: 'rose', scale: 0.95 },
    { tx: -16, ty: -4, curve: -9, palette: 'ivory', scale: 0.88 },
    { tx: 17, ty: -3, curve: 9, palette: 'ivory', scale: 0.88 },
    { tx: 0, ty: -14, curve: 1, palette: 'blush', scale: 1.0 },
  ];

  // Draw stems from bottom (0, 25) up to each flower head
  stemTargets.forEach((stem, idx) => {
    const steps = 46;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const omt = 1 - t;
      const sx = (idx % 3 - 1) * 0.7;
      const sy = 25;
      const cx = stem.curve * 1.35;
      const cy = 7;
      const px = omt * omt * sx + 2 * omt * t * cx + t * t * stem.tx;
      const py = omt * omt * sy + 2 * omt * t * cy + t * t * stem.ty;

      const greenShade =
        t < 0.3
          ? '#65c446'
          : t < 0.7
            ? '#84e05a'
            : '#b2ee82';

      pushCell(px, py, greenShade, 0.04 + t * 0.36, 'stem', idx);
      if (t < 0.4) {
        pushCell(px + (stem.tx < 0 ? 1 : -1), py, '#4fa939', 0.05 + t * 0.34, 'stem', idx + 3);
      }

      // Add graceful pointed leaves along stems
      if (i === 15 || i === 25) {
        const dir = stem.tx < 0 ? -1 : 1;
        for (let l = 1; l <= 8; l++) {
          const lx = px + dir * l * 0.95;
          const ly = py - l * 0.42 + l * l * 0.045;
          pushCell(lx, ly, l > 4 ? '#a3e874' : '#5ec144', 0.2 + l * 0.025, 'leaf', idx + l);
          if (l < 6) {
            pushCell(lx, ly + 1, '#4ca038', 0.22 + l * 0.025, 'leaf', idx + l + 1);
          }
        }
      }
    }
  });

  // Dense gathered emerald stem bouquet base
  for (let y = 7; y <= 25; y++) {
    const spread = Math.max(1, Math.round((26 - y) * 0.48));
    for (let x = -spread; x <= spread; x++) {
      if ((Math.abs(x * 7 + y * 11) % 6) !== 0) {
        const shade = (x + y) % 3 === 0 ? '#a8ec7c' : (x + y) % 2 === 0 ? '#6fd14f' : '#4fa338';
        pushCell(x, y, shade, 0.03 + ((26 - y) / 26) * 0.26, 'leaf', x + y);
      }
    }
  }

  // Distinct 6-petal star-shaped lilies
  const palettes: Record<string, { outer: string; mid: string; inner: string; core: string }> = {
    rose: { outer: '#9b3d6d', mid: '#d66b9d', inner: '#f7bad3', core: '#ffefc2' },
    magenta: { outer: '#853160', mid: '#c4548b', inner: '#f2a2c7', core: '#fff3cf' },
    blush: { outer: '#b0527f', mid: '#e586b1', inner: '#fbd0e3', core: '#fff5d6' },
    ivory: { outer: '#b4aeb9', mid: '#dcd6e0', inner: '#fbf8fa', core: '#f6d88b' },
  };

  stemTargets.forEach((flower, idx) => {
    const pal = palettes[flower.palette];
    const petalCount = 6;
    const petalLength = 7.4 * flower.scale;
    const rotOffset = (idx * 0.52) % (Math.PI / 3);

    for (let p = 0; p < petalCount; p++) {
      const baseAngle = rotOffset + (p * Math.PI * 2) / petalCount;
      for (let r = 1.2; r <= petalLength; r += 0.65) {
        const norm = r / petalLength;
        // Tapered pointed lily petal profile
        const width = Math.sin(norm * Math.PI) * 1.65 * (1.15 - norm * 0.35);
        for (let w = -width; w <= width; w += 0.8) {
          const px = flower.tx + Math.cos(baseAngle) * r - Math.sin(baseAngle) * w;
          const py = flower.ty + Math.sin(baseAngle) * r + Math.cos(baseAngle) * w;
          const color = norm < 0.35 ? pal.inner : norm < 0.72 ? pal.mid : pal.outer;
          const revealAt = 0.4 + norm * 0.34 + (idx % 4) * 0.02;
          pushCell(px, py, color, revealAt, 'petal', idx * 11 + p);
        }
      }
    }

    // Bright stamen center
    pushCell(flower.tx, flower.ty, pal.core, 0.64, 'center', idx);
    pushCell(flower.tx + 1, flower.ty, '#fff7dc', 0.67, 'center', idx + 1);
    pushCell(flower.tx, flower.ty - 1, '#ffd978', 0.67, 'center', idx + 2);
  });

  return cells;
}

export const BloomIntro: React.FC<BloomIntroProps> = ({
  recipientName,
  senderName,
  sfxMuted,
  onToggleSfxMute,
  onContinue,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dissolving, setDissolving] = useState(false);
  const [showTitle, setShowTitle] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const dissolveStartRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cells = buildBouquetCells();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drops: RainDrop[] = Array.from({ length: 34 }, (_, i) => ({
      x: (i / 34) * width + ((i * 37) % 32),
      y: -((i * 83) % Math.max(height, 400)),
      speed: 2.2 + (i % 5) * 0.65,
      length: 7 + (i % 6) * 2,
      charOffset: i * 3,
    }));

    const startTime = performance.now();
    const bloomDuration = reducedMotion ? 100 : 3400;
    const bloomAudioSteps = [0.14, 0.28, 0.44, 0.58, 0.72, 0.86];
    let nextAudioStep = 0;
    let rafId = 0;
    let titleShown = false;

    // Attempt to unlock audio softly if the browser allows it or on early movement
    unlockAudioContext();
    const wakeAudio = () => {
      unlockAudioContext();
    };
    window.addEventListener('pointermove', wakeAudio, { once: true, passive: true });
    window.addEventListener('keydown', wakeAudio, { once: true });

    const renderFrame = (now: number) => {
      const elapsed = now - startTime;
      const bloomProgress = Math.min(1, elapsed / bloomDuration);

      if (!reducedMotion && nextAudioStep < bloomAudioSteps.length && bloomProgress >= bloomAudioSteps[nextAudioStep]) {
        playBloomNote(nextAudioStep);
        nextAudioStep += 1;
      }

      if (!titleShown && bloomProgress >= 0.72) {
        titleShown = true;
        setShowTitle(true);
      }

      const dissolveElapsed =
        dissolveStartRef.current !== null ? now - dissolveStartRef.current : 0;
      const dissolveProgress =
        dissolveStartRef.current !== null ? Math.min(1, dissolveElapsed / 1150) : 0;

      // Velvet charcoal backdrop
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric glow behind bouquet
      const centerX = width / 2;
      const centerY = height * 0.45;
      const glowRadius = Math.min(width, height) * 0.42;
      const glow = ctx.createRadialGradient(centerX, centerY, 10, centerX, centerY, glowRadius);
      glow.addColorStop(0, `rgba(216, 113, 160, ${0.09 * (1 - dissolveProgress)})`);
      glow.addColorStop(0.55, `rgba(101, 196, 70, ${0.05 * (1 - dissolveProgress)})`);
      glow.addColorStop(1, 'rgba(9, 9, 11, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle falling green ASCII rain particles (fades gently as bouquet completes)
      const rainOpacity = Math.max(0.08, (1 - bloomProgress * 0.72) * (1 - dissolveProgress));
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const drop of drops) {
        if (!reducedMotion) {
          drop.y += drop.speed;
          if (drop.y - drop.length * 14 > height) {
            drop.y = -40;
          }
        }
        for (let k = 0; k < drop.length; k++) {
          const py = drop.y - k * 14;
          if (py < -20 || py > height + 20) continue;
          const tailAlpha = (1 - k / drop.length) * rainOpacity * 0.75;
          ctx.fillStyle = k === 0 ? `rgba(195, 255, 168, ${tailAlpha})` : `rgba(116, 212, 86, ${tailAlpha})`;
          const ch = GLYPHS[(drop.charOffset + k + Math.floor(elapsed / 260)) % GLYPHS.length];
          ctx.fillText(ch, drop.x % width, py);
        }
      }

      // Render pixel-ASCII bouquet
      const cellSize = Math.max(5.5, Math.min(8.5, Math.min(width, height) / 92));
      ctx.font = `600 ${Math.round(cellSize + 1.5)}px "JetBrains Mono", monospace`;

      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (bloomProgress < c.revealAt) continue;

        const localPop = Math.min(1, (bloomProgress - c.revealAt) / 0.16);
        const sway =
          reducedMotion || dissolveProgress > 0
            ? 0
            : Math.sin(elapsed * 0.0016 + c.y * 0.09) * (c.kind === 'petal' ? 1.4 : 0.5);

        let drawX = centerX + c.x * cellSize + sway;
        let drawY = centerY + c.y * cellSize;
        let alpha = localPop;

        if (dissolveProgress > 0) {
          const wave = Math.max(0, dissolveProgress * 1.4 - (c.y + 30) / 80);
          drawX += c.vx * wave * 120;
          drawY += c.vy * wave * 130 - wave * 55;
          alpha = Math.max(0, 1 - wave * 1.35);
        }

        if (alpha <= 0.02) continue;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = c.color;
        ctx.fillText(c.char, drawX, drawY);
      }

      // Sparkle sweep wave during dissolve transition
      if (dissolveProgress > 0) {
        const sparkleCount = 64;
        for (let s = 0; s < sparkleCount; s++) {
          const sx = (s / sparkleCount) * width;
          const waveY =
            height * 0.5 +
            Math.sin(s * 0.5 + dissolveProgress * 6) * 52 -
            (dissolveProgress - 0.3) * 140;
          const sAlpha = Math.sin(dissolveProgress * Math.PI) * 0.9;
          ctx.globalAlpha = Math.max(0, sAlpha);
          ctx.fillStyle = s % 2 === 0 ? '#f9b8d4' : '#ffffff';
          ctx.fillRect(sx, waveY, 2.5, 2.5);
        }
      }

      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', wakeAudio);
      window.removeEventListener('pointermove', wakeAudio);
      window.removeEventListener('keydown', wakeAudio);
    };
  }, []);

  const handleOpenKeepsake = () => {
    if (dissolving) return;
    unlockAudioContext();
    playBloomEnter();
    setDissolving(true);
    dissolveStartRef.current = performance.now();
    window.setTimeout(() => {
      onContinue();
    }, 900);
  };

  return (
    <main
      data-stage="bloom"
      role="button"
      tabIndex={0}
      aria-label="Click anywhere to enter your keepsake"
      onClick={handleOpenKeepsake}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleOpenKeepsake();
        }
      }}
      onMouseMove={(e) => setCursorPos({ x: e.clientX, y: e.clientY })}
      className="relative w-full h-screen overflow-hidden bg-[#09090b] select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#f0a2c0]"
    >
      <canvas
        ref={canvasRef}
        data-testid="bloom-canvas"
        className="block w-full h-full"
        aria-label="Animated blooming pixel lily bouquet"
      />

      {/* Quiet top-right audio toggle (stops click propagation so it never accidentally enters) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSfxMute();
        }}
        aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
        title={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
        className="fixed top-4 right-4 z-30 w-11 h-11 rounded-full flex items-center justify-center text-[#f5dce6]/75 hover:text-[#fff7fa] hover:bg-white/10 transition-colors cursor-pointer"
      >
        {sfxMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
      </button>

      {/* Subtle trailing heart outline like the video reference */}
      {cursorPos && (
        <Heart
          className="fixed pointer-events-none w-4 h-4 text-[#f07ca4]/75 transition-transform duration-150 ease-out"
          style={{
            left: `${cursorPos.x + 14}px`,
            top: `${cursorPos.y + 14}px`,
          }}
          strokeWidth={1.6}
          aria-hidden="true"
        />
      )}

      {/* Serif dedication + airy borderless click-anywhere cue */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[13%] flex flex-col items-center text-center px-6 transition-all duration-700 ${
          showTitle ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        <p className="font-serif italic text-xl sm:text-2xl text-[#f5dce6]/85 tracking-wide">
          for
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#fff7fa] tracking-wide mt-0.5">
          {recipientName}
        </h1>
        <p className="mt-2 font-mono text-xs text-[#d7c2cc]/70 tracking-wider">
          a digital keepsake from {senderName}
        </p>
        <p
          data-testid="bloom-enter-hint"
          className="mt-7 font-mono text-xs tracking-[0.2em] lowercase text-[#f5dce6]/80 animate-pulse"
        >
          {dissolving ? 'entering...' : 'click anywhere to enter'}
        </p>
      </div>
    </main>
  );
};
