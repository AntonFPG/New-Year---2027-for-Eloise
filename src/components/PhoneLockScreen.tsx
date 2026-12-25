import React, { useEffect, useRef, useState } from 'react';
import { ChevronRight, Heart, Lock, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { playSoftTap, playUnlock, unlockAudioContext } from '../utils/soundEffects';
import { LetterDesktopIcon, RoseKeepsakeIcon } from './RetroIcons';

interface PhoneLockScreenProps {
  recipientName: string;
  senderName: string;
  sfxMuted: boolean;
  onToggleSfxMute: () => void;
  onUnlock: () => void;
  onReplayBloom: () => void;
}

export const PhoneLockScreen: React.FC<PhoneLockScreenProps> = ({
  recipientName,
  senderName,
  sfxMuted,
  onToggleSfxMute,
  onUnlock,
  onReplayBloom,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [dragPct, setDragPct] = useState(0);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerStartXRef = useRef<number>(0);
  const movedDuringDragRef = useRef<boolean>(false);

  const triggerUnlock = () => {
    unlockAudioContext();
    playUnlock();
    onUnlock();
  };

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const timeString = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  const dateString = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setDragging(true);
    movedDuringDragRef.current = false;
    pointerStartXRef.current = e.clientX;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !trackRef.current) return;
    const trackWidth = Math.max(1, trackRef.current.clientWidth - 52);
    const delta = Math.max(0, e.clientX - pointerStartXRef.current);
    if (delta > 8) {
      movedDuringDragRef.current = true;
    }
    const pct = Math.min(100, Math.round((delta / trackWidth) * 100));
    setDragPct(pct);
    if (pct >= 55) {
      setDragging(false);
      triggerUnlock();
    }
  };

  const handlePointerUp = () => {
    if (!dragging) return;
    setDragging(false);
    if (dragPct >= 50) {
      triggerUnlock();
    } else if (!movedDuringDragRef.current) {
      triggerUnlock();
    } else {
      setDragPct(0);
    }
  };

  const handleClickUnlock = () => {
    if (movedDuringDragRef.current) {
      movedDuringDragRef.current = false;
      return;
    }
    triggerUnlock();
  };

  return (
    <main
      data-stage="lock"
      className="relative w-full h-screen overflow-hidden flex items-center justify-center md:p-4 select-none"
    >
      {/* Striped pastel wallpaper & soft peach desk on desktop */}
      <div className="hidden md:block absolute inset-0 desk-striped-wall" aria-hidden="true" />
      <div
        className="hidden md:block absolute inset-x-0 bottom-0 h-[22%] desk-wood-surface border-t-2 border-[#d4a58b]"
        aria-hidden="true"
      />

      {/* Pastel Retro Phone Chassis */}
      <div className="relative z-10 w-full h-full md:w-[404px] md:h-[min(826px,calc(100vh-36px))] md:rounded-[46px] md:p-3 retro-phone-chassis flex flex-col">
        {/* Decorative hardware side buttons on desktop */}
        <div
          className="hidden md:block absolute -left-[5px] top-28 w-[4px] h-10 rounded-l bg-[#4a3746]"
          aria-hidden="true"
        />
        <div
          className="hidden md:block absolute -left-[5px] top-42 w-[4px] h-12 rounded-l bg-[#4a3746]"
          aria-hidden="true"
        />
        <div
          className="hidden md:block absolute -right-[5px] top-36 w-[4px] h-14 rounded-r bg-[#4a3746]"
          aria-hidden="true"
        />

        {/* Inner Phone Screen */}
        <div className="relative flex-1 flex flex-col overflow-hidden md:rounded-[34px] md:border-2 md:border-[#4a3746] memory-desktop-bg">
          <div className="absolute inset-0 pixel-dither-overlay pointer-events-none" aria-hidden="true" />

          {/* Rolling pastel Bliss hills at bottom */}
          <svg
            viewBox="0 0 400 220"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 w-full h-[38%] pointer-events-none"
            aria-hidden="true"
          >
            <path d="M0 120 Q110 55 230 110 T400 95 L400 220 L0 220 Z" fill="#b7e287" />
            <path d="M0 148 Q160 88 300 132 T400 124 L400 220 L0 220 Z" fill="#95cf59" />
            <path d="M0 176 Q140 142 290 168 T400 160 L400 220 L0 220 Z" fill="#7fc147" />
          </svg>

          {/* Speaker notch on desktop */}
          <div className="hidden md:flex items-center justify-center gap-2 pt-2.5 pb-1 relative z-10" aria-hidden="true">
            <span className="w-12 h-1.5 rounded-full bg-[#4a3746]/80" />
            <span className="w-2 h-2 rounded-full bg-[#4a3746]/70" />
          </div>

          {/* Status bar */}
          <header className="relative z-10 flex items-center justify-between px-5 pt-2 pb-1 text-[11px] font-mono text-[#3b2937]">
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3 h-3 fill-[#e5598a] text-[#e5598a]" />
              <span>loveOS</span>
            </span>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleSfxMute}
                aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="inline-flex items-center justify-center w-6 h-6 rounded text-[#4a3746] hover:text-[#e5598a] cursor-pointer"
              >
                {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Lock className="w-3 h-3" />
                <span>100%</span>
              </span>
            </div>
          </header>

          {/* Lock Screen Clock & Dedication */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-between px-5 pt-7 pb-8">
            <div className="text-center space-y-1">
              <p className="font-mono text-xs text-[#6d4f63]">{dateString}</p>
              <h1 className="font-serif text-6xl font-semibold text-[#2c2129] tracking-tight tabular-nums leading-none">
                {timeString}
              </h1>
              <p className="font-serif italic text-lg text-[#5e4456] pt-1">
                for {recipientName}
              </p>
            </div>

            {/* Lock Screen Keepsake Notification */}
            <div className="w-full space-y-2.5 animate-fade-slide-up">
              <button
                type="button"
                onClick={triggerUnlock}
                className="w-full text-left rounded-2xl bg-[#fffaf8]/92 hover:bg-white border-[1.5px] border-[#4a3746] shadow-[3px_3px_0_rgba(74,55,70,0.16)] p-3.5 flex items-center gap-3 cursor-pointer transition-transform active:scale-[0.99]"
              >
                <LetterDesktopIcon className="w-10 h-10 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[11px] font-semibold text-[#2c2129]">
                      letter.txt · {senderName}
                    </p>
                    <span className="font-mono text-[10px] text-[#8a6d80]">now</span>
                  </div>
                  <p className="text-xs text-[#4a3746] mt-0.5 line-clamp-2 leading-snug">
                    I built a little keepsake phone with our love letter, memories, photos &amp; bouquet.
                  </p>
                </div>
              </button>

              <div className="rounded-2xl bg-[#fffaf8]/85 border border-[#d6becb] px-3.5 py-2.5 flex items-center gap-3">
                <RoseKeepsakeIcon className="w-8 h-8 shrink-0" />
                <p className="text-xs text-[#4a3746] leading-snug">
                  <span className="font-mono font-semibold text-[#2c2129]">bouquet</span> — Your flowers are waiting inside
                </p>
              </div>
            </div>

            {/* Swipe or Tap to Unlock Control */}
            <div className="w-full space-y-3">
              <div
                ref={trackRef}
                role="button"
                tabIndex={0}
                data-testid="unlock-phone-control"
                aria-label="Swipe or tap to unlock phone"
                onClick={handleClickUnlock}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerUnlock();
                  }
                }}
                className="relative w-full h-14 rounded-full bg-[#fffaf8]/90 border-2 border-[#4a3746] shadow-[3px_3px_0_rgba(74,55,70,0.2)] flex items-center px-1.5 cursor-pointer touch-none overflow-hidden"
              >
                <div
                  className="relative z-10 w-11 h-11 rounded-full bg-[#f497b8] border-2 border-[#4a3746] flex items-center justify-center text-[#2c2129] shadow-sm transition-transform"
                  style={{
                    transform: `translateX(${dragPct * 2.4}px)`,
                  }}
                >
                  <ChevronRight className="w-5 h-5" />
                </div>
                <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 font-mono text-xs font-semibold text-[#3b2937] tracking-wide">
                  Swipe or tap to unlock
                </span>
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    onReplayBloom();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-mono text-[#3b2937] bg-white/70 hover:bg-white/95 border border-[#4a3746]/30 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Replay Flower Bloom</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};
