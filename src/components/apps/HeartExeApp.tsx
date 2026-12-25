import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { PhoneAppId } from '../../types';

interface HeartExeAppProps {
  recipientName: string;
  heartClicks: number;
  onHeartClick: () => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
  onOpenApp: (id: PhoneAppId) => void;
}

const SWEET_LINES = [
  'Every tap sends a tiny kiss across the room.',
  'My favorite place is still right next to you.',
  'You are the best part of every ordinary day.',
  'Still falling for you harder than the first year.',
  'Infinite hearts, all reserved for you.',
];

export const HeartExeApp: React.FC<HeartExeAppProps> = ({
  recipientName,
  heartClicks,
  onHeartClick,
  onBurstHearts,
  onOpenApp,
}) => {
  const [pressed, setPressed] = useState(false);

  const line = SWEET_LINES[heartClicks % SWEET_LINES.length];

  const handleTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    setPressed(true);
    window.setTimeout(() => setPressed(false), 160);
    onBurstHearts(e.clientX, e.clientY);
    void onHeartClick();
  };

  return (
    <div className="p-4 flex flex-col items-center text-center space-y-5">
      <div className="space-y-1 pt-2">
        <p className="font-mono text-[11px] text-[#8a6d80]">heart.exe · running forever</p>
        <h2 className="font-serif text-2xl font-semibold text-[#2c2129]">
          Tap to send love to {recipientName}
        </h2>
      </div>

      {/* Giant pixel-styled retro heart button */}
      <button
        type="button"
        onClick={handleTap}
        data-testid="heart-exe-button"
        aria-label="Send a burst of hearts"
        className={`relative w-44 h-44 rounded-2xl bg-gradient-to-b from-[#fff1f6] to-[#fce1ec] border-2 border-[#4a3746] shadow-[4px_4px_0_rgba(74,55,70,0.2)] flex items-center justify-center cursor-pointer transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#e5598a] ${
          pressed ? 'scale-95' : 'hover:scale-[1.02]'
        }`}
      >
        <svg viewBox="0 0 64 64" className="w-28 h-28 drop-shadow-sm" aria-hidden="true">
          <path
            d="M32 54C32 54 9 39.8 9 23.2C9 15.5 14.8 10 22 10C26.4 10 30 12.2 32 15.6C34 12.2 37.6 10 42 10C49.2 10 55 15.5 55 23.2C55 39.8 32 54 32 54Z"
            fill="#f26b9a"
            stroke="#4a3746"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="18" y="18" width="5.5" height="5.5" rx="1" fill="#fff7fa" />
          <rect x="24" y="15" width="3.5" height="3.5" rx="0.8" fill="#ffe1ed" />
        </svg>
      </button>

      {/* Persisted counter */}
      <div className="w-full rounded-xl bg-[#fffdfb] border border-[#ecd9e3] px-4 py-3.5 space-y-1.5">
        <p
          data-testid="heart-clicks-count"
          className="font-mono text-2xl font-semibold text-[#8f2d56] tabular-nums"
        >
          {heartClicks.toLocaleString()} {heartClicks === 1 ? 'heart' : 'hearts'}
        </p>
        <p className="font-serif text-lg text-[#4a3746] leading-snug">{line}</p>
      </div>

      <button
        type="button"
        onClick={() => onOpenApp('reasons')}
        className="retro-button inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-[#ffe7a3] hover:bg-[#ffdc7c] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Read Why You Rock</span>
      </button>
    </div>
  );
};
