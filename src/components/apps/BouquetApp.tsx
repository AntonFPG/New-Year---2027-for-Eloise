import React from 'react';
import { Lock, RotateCcw } from 'lucide-react';
import type { KeepsakeBundle, PhoneAppId } from '../../types';
import { calculateAnniversaryCountdown } from '../../utils/countdown';
import { computeResolutionStats } from '../../utils/validation';

interface BouquetAppProps {
  bundle: KeepsakeBundle;
  onOpenApp: (id: PhoneAppId) => void;
  onReplayBloom: () => void;
  onLockPhone: () => void;
}

export const BouquetApp: React.FC<BouquetAppProps> = ({
  bundle,
  onOpenApp,
  onReplayBloom,
  onLockPhone,
}) => {
  const countdown = calculateAnniversaryCountdown(
    bundle.space.anniversaryDate,
    bundle.space.weddingYear
  );
  const resStats = computeResolutionStats(bundle.resolutions);

  return (
    <div className="p-4 space-y-4">
      {/* Dark velvet Bouquet Centerpiece matching the video's "Your Bouquet" */}
      <div className="rounded-xl bg-[#18131a] border-2 border-[#4a3746] p-5 text-center space-y-3 shadow-md">
        <p className="font-mono text-[10px] text-[#d9a4bd] tracking-widest uppercase">
          for {bundle.space.recipientName}
        </p>

        <div className="flex justify-center py-1">
          <svg
            viewBox="0 0 180 150"
            className="w-40 h-32 animate-gentle-bob"
            aria-label="Rose keepsake bouquet"
          >
            {/* Stems */}
            <path d="M90 138L62 72" stroke="#539e5f" strokeWidth="4" strokeLinecap="round" />
            <path d="M90 138L90 56" stroke="#63b56f" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M90 138L118 72" stroke="#539e5f" strokeWidth="4" strokeLinecap="round" />
            <path d="M90 138L74 88" stroke="#488c53" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M90 138L106 88" stroke="#488c53" strokeWidth="3.5" strokeLinecap="round" />

            {/* Leaves */}
            <path d="M72 106C56 105 46 95 45 84C58 84 68 92 72 106Z" fill="#6cc076" />
            <path d="M108 106C124 105 134 95 135 84C122 84 112 92 108 106Z" fill="#7fd189" />
            <path d="M84 114C70 116 60 110 56 102C68 100 78 105 84 114Z" fill="#4f9b5b" />

            {/* Ribbon */}
            <rect x="78" y="118" width="24" height="9" rx="3" fill="#f3a4c2" stroke="#ffe1ed" strokeWidth="1.2" />
            <path d="M84 127L76 142M96 127L104 142" stroke="#f3a4c2" strokeWidth="3" strokeLinecap="round" />

            {/* Left Rose */}
            <circle cx="58" cy="64" r="18" fill="#ea82a8" stroke="#ffd8e6" strokeWidth="1.5" />
            <circle cx="58" cy="63" r="11" fill="#d95c88" />
            <path d="M52 61C55 56 62 56 64 62C65 66 61 70 57 69" stroke="#ffe5ee" strokeWidth="1.8" strokeLinecap="round" />

            {/* Right Rose */}
            <circle cx="122" cy="64" r="18" fill="#ea82a8" stroke="#ffd8e6" strokeWidth="1.5" />
            <circle cx="122" cy="63" r="11" fill="#d95c88" />
            <path d="M116 61C119 56 126 56 128 62C129 66 125 70 121 69" stroke="#ffe5ee" strokeWidth="1.8" strokeLinecap="round" />

            {/* Blush accent blooms */}
            <circle cx="72" cy="82" r="13" fill="#f7bdd3" />
            <circle cx="72" cy="82" r="6" fill="#e67ea5" />
            <circle cx="108" cy="82" r="13" fill="#f7bdd3" />
            <circle cx="108" cy="82" r="6" fill="#e67ea5" />

            {/* Center Rose */}
            <circle cx="90" cy="46" r="22" fill="#f497b8" stroke="#ffe2ed" strokeWidth="1.6" />
            <circle cx="90" cy="45" r="14" fill="#e05a89" />
            <path d="M82 43C85.5 36.5 95 36.5 97.5 43.5C99 48 94.5 53 89 52.5C84.5 52 83 48 86 45" stroke="#fff0f5" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-semibold text-[#fff7fa]">Your Bouquet</h2>
          <p className="text-xs text-[#d7c2cc] mt-1">
            Handpicked by {bundle.space.senderName} — never wilts, always yours.
          </p>
        </div>
      </div>

      {/* Clickable Keepsake Summary Tiles */}
      <div className="grid grid-cols-2 gap-2.5 text-left">
        <button
          type="button"
          onClick={() => onOpenApp('memories')}
          className="retro-button p-3 rounded-lg bg-[#fffaf0] hover:bg-[#fff2d4] cursor-pointer text-left"
        >
          <p className="font-mono text-xl font-semibold text-[#2c2129] tabular-nums">
            {bundle.memories.length}
          </p>
          <p className="font-mono text-[11px] text-[#7c6173] mt-0.5">Saved Memories</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenApp('photos')}
          className="retro-button p-3 rounded-lg bg-[#f3f9ff] hover:bg-[#e2f0ff] cursor-pointer text-left"
        >
          <p className="font-mono text-xl font-semibold text-[#2c2129] tabular-nums">
            {bundle.photos.length}
          </p>
          <p className="font-mono text-[11px] text-[#7c6173] mt-0.5">35mm Photos</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenApp('countdown')}
          className="retro-button p-3 rounded-lg bg-[#fff3f8] hover:bg-[#fce2ee] cursor-pointer text-left"
        >
          <p className="font-mono text-xl font-semibold text-[#8f2d56] tabular-nums">
            {countdown.isToday ? 'Today!' : `${countdown.days}d`}
          </p>
          <p className="font-mono text-[11px] text-[#7c6173] mt-0.5">To Anniversary</p>
        </button>

        <button
          type="button"
          onClick={() => onOpenApp('resolutions')}
          className="retro-button p-3 rounded-lg bg-[#f2fbf5] hover:bg-[#dff4e6] cursor-pointer text-left"
        >
          <p className="font-mono text-xl font-semibold text-[#2a5c41] tabular-nums">
            {resStats.completed}/{resStats.total}
          </p>
          <p className="font-mono text-[11px] text-[#557061] mt-0.5">
            {bundle.space.resolutionYear} Goals
          </p>
        </button>
      </div>

      {/* Replay Bloom & Lock Phone actions */}
      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={onReplayBloom}
          className="retro-button w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Watch Flower Bloom Again</span>
        </button>

        <button
          type="button"
          onClick={onLockPhone}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-[#dfced7] hover:bg-[#fbf2f6] text-xs font-mono text-[#6a5263] cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Back to Lock Screen</span>
        </button>
      </div>
    </div>
  );
};
