import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronLeft, Heart, Lock, Music, Pause, Volume2, VolumeX } from 'lucide-react';
import { useBackgroundSong } from '../hooks/useBackgroundSong';
import type {
  KeepsakeBundle,
  KeepsakeSpace,
  MapPinEntry,
  MemoryEntry,
  PhoneAppId,
  PhotoEntry,
  ReasonEntry,
  ResolutionEntry,
  VoiceMemoEntry,
} from '../types';
import { calculateAnniversaryCountdown, formatNiceDate, formatOrdinal } from '../utils/countdown';
import { playAppClose, playAppOpen, playHeartPop, playSoftTap } from '../utils/soundEffects';
import { HeartBurst, type HeartParticle } from './HeartBurst';
import {
  CountdownDesktopIcon,
  HeartExeIcon,
  LetterDesktopIcon,
  MemoriesDesktopIcon,
  MemoryMapIcon,
  PhotosDesktopIcon,
  ReasonsDesktopIcon,
  ResolutionsDesktopIcon,
  RoseKeepsakeIcon,
  SongAppIcon,
  VoiceMemoIcon,
} from './RetroIcons';
import { BouquetApp } from './apps/BouquetApp';
import { HeartExeApp } from './apps/HeartExeApp';
import { MemoryMapApp } from './apps/MemoryMapApp';
import { OurSongApp } from './apps/OurSongApp';
import { VoiceMemoApp } from './apps/VoiceMemoApp';
import { AnniversaryWindow } from './windows/AnniversaryWindow';
import { LoveLetterWindow } from './windows/LoveLetterWindow';
import { MemoriesWindow } from './windows/MemoriesWindow';
import { PhotoGalleryWindow } from './windows/PhotoGalleryWindow';
import { ReasonsWindow } from './windows/ReasonsWindow';
import { ResolutionsWindow } from './windows/ResolutionsWindow';

interface PhoneShellProps {
  bundle: KeepsakeBundle;
  user: User | null;
  authBusy: boolean;
  sfxMuted: boolean;
  onToggleSfxMute: () => void;
  onSaveLetter: (
    patch: Pick<
      KeepsakeSpace,
      'letterTitle' | 'letterBody' | 'letterSignOff' | 'recipientName' | 'senderName'
    >
  ) => Promise<void>;
  onSaveAnniversary: (
    patch: Pick<KeepsakeSpace, 'anniversaryDate' | 'weddingYear' | 'anniversaryNote'>
  ) => Promise<void>;
  onSaveSong: (
    patch: Pick<
      KeepsakeSpace,
      'songTitle' | 'songArtist' | 'songNote' | 'songAudioUrl' | 'songTiktokId' | 'songYoutubeId'
    >
  ) => Promise<void>;
  onHeartClick: () => Promise<void>;
  onAddMemory: (input: Omit<MemoryEntry, 'id' | 'hearts'>) => Promise<void>;
  onHeartMemory: (memory: MemoryEntry) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onAddPhoto: (input: Omit<PhotoEntry, 'id'>) => Promise<void>;
  onDeletePhoto: (id: string) => Promise<void>;
  onAddResolution: (input: Omit<ResolutionEntry, 'id'>) => Promise<void>;
  onToggleResolution: (item: ResolutionEntry, completed: boolean) => Promise<void>;
  onDeleteResolution: (id: string) => Promise<void>;
  onAddReason: (input: Omit<ReasonEntry, 'id' | 'hearts'>) => Promise<void>;
  onHeartReason: (reason: ReasonEntry) => Promise<void>;
  onDeleteReason: (id: string) => Promise<void>;
  onAddVoiceMemo: (input: Omit<VoiceMemoEntry, 'id'>) => Promise<void>;
  onDeleteVoiceMemo: (id: string) => Promise<void>;
  onAddMapPin: (input: Omit<MapPinEntry, 'id'>) => Promise<void>;
  onDeleteMapPin: (id: string) => Promise<void>;
  onSignInGoogle: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onReplayBloom: () => void;
  onLockPhone: () => void;
}

interface AppGridItem {
  id: PhoneAppId;
  label: string;
  headerTitle: string;
  renderIcon: (className?: string) => React.ReactNode;
}

const PHONE_APPS: AppGridItem[] = [
  {
    id: 'letter',
    label: 'letter.txt',
    headerTitle: 'letter.txt',
    renderIcon: (c) => <LetterDesktopIcon className={c} />,
  },
  {
    id: 'reasons',
    label: 'why you rock',
    headerTitle: 'why you rock',
    renderIcon: (c) => <ReasonsDesktopIcon className={c} />,
  },
  {
    id: 'memories',
    label: 'remember when',
    headerTitle: 'remember when',
    renderIcon: (c) => <MemoriesDesktopIcon className={c} />,
  },
  {
    id: 'photos',
    label: 'photos',
    headerTitle: 'photos',
    renderIcon: (c) => <PhotosDesktopIcon className={c} />,
  },
  {
    id: 'song',
    label: 'our song',
    headerTitle: 'our song',
    renderIcon: (c) => <SongAppIcon className={c} />,
  },
  {
    id: 'heart',
    label: 'heart.exe',
    headerTitle: 'heart.exe',
    renderIcon: (c) => <HeartExeIcon className={c} />,
  },
  {
    id: 'voice',
    label: 'voice memo',
    headerTitle: 'voice memo',
    renderIcon: (c) => <VoiceMemoIcon className={c} />,
  },
  {
    id: 'resolutions',
    label: 'future plans',
    headerTitle: 'future plans',
    renderIcon: (c) => <ResolutionsDesktopIcon className={c} />,
  },
  {
    id: 'countdown',
    label: 'countdown',
    headerTitle: 'anniversary',
    renderIcon: (c) => <CountdownDesktopIcon className={c} />,
  },
  {
    id: 'bouquet',
    label: 'bouquet',
    headerTitle: 'your bouquet',
    renderIcon: (c) => <RoseKeepsakeIcon className={c} />,
  },
  {
    id: 'map',
    label: 'memory map',
    headerTitle: 'memory map',
    renderIcon: (c) => <MemoryMapIcon className={c} />,
  },
];

const DOCK_IDS: PhoneAppId[] = ['letter', 'photos', 'song', 'bouquet'];

export const PhoneShell: React.FC<PhoneShellProps> = ({
  bundle,
  user,
  authBusy,
  sfxMuted,
  onToggleSfxMute,
  onSaveLetter,
  onSaveAnniversary,
  onSaveSong,
  onHeartClick,
  onAddMemory,
  onHeartMemory,
  onDeleteMemory,
  onAddPhoto,
  onDeletePhoto,
  onAddResolution,
  onToggleResolution,
  onDeleteResolution,
  onAddReason,
  onHeartReason,
  onDeleteReason,
  onAddVoiceMemo,
  onDeleteVoiceMemo,
  onAddMapPin,
  onDeleteMapPin,
  onSignInGoogle,
  onSignOut,
  onReplayBloom,
  onLockPhone,
}) => {
  const [activeApp, setActiveApp] = useState<PhoneAppId | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [particles, setParticles] = useState<HeartParticle[]>([]);

  // Persistent background song engine — keeps playing across Home Screen & every app
  const bgSong = useBackgroundSong(bundle.space.songAudioUrl);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const openApp = useCallback((appId: PhoneAppId) => {
    playAppOpen();
    setActiveApp(appId);
  }, []);

  const closeToHome = useCallback(() => {
    playAppClose();
    setActiveApp(null);
  }, []);

  const burstHearts = useCallback((x: number, y: number) => {
    playHeartPop();
    const colors = ['#e5598a', '#f287b0', '#ff6e9c', '#f5a5c4', '#d84579'];
    const baseId = Date.now() * 100 + Math.floor(Math.random() * 90);
    const batch: HeartParticle[] = Array.from({ length: 7 }, (_, i) => ({
      id: baseId + i,
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 14,
      size: 13 + Math.round(Math.random() * 9),
      driftX: Math.round((Math.random() - 0.5) * 86),
      color: colors[i % colors.length],
    }));
    setParticles((prev) => [...prev, ...batch]);
    window.setTimeout(() => {
      const ids = new Set(batch.map((b) => b.id));
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1250);
  }, []);

  const clockLabel = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const countdown = calculateAnniversaryCountdown(
    bundle.space.anniversaryDate,
    bundle.space.weddingYear,
    now
  );

  const activeMeta = activeApp ? PHONE_APPS.find((a) => a.id === activeApp) ?? null : null;

  return (
    <main
      data-stage="phone"
      className="relative w-full h-screen overflow-hidden flex items-center justify-center md:p-4"
    >
      {/* Striped pastel wallpaper & soft peach desk on desktop */}
      <div className="hidden md:block absolute inset-0 desk-striped-wall" aria-hidden="true" />
      <div
        className="hidden md:block absolute inset-x-0 bottom-0 h-[22%] desk-wood-surface border-t-2 border-[#d4a58b]"
        aria-hidden="true"
      />

      {/* Pastel Retro Smartphone Chassis */}
      <div className="relative z-10 w-full h-full md:w-[408px] md:h-[min(838px,calc(100vh-32px))] md:rounded-[46px] md:p-3 retro-phone-chassis flex flex-col">
        {/* Decorative tactile side buttons on desktop */}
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

        {/* Phone Screen Container */}
        <div className="relative flex-1 flex flex-col overflow-hidden md:rounded-[34px] md:border-2 md:border-[#4a3746] memory-desktop-bg">
          {/* Speaker slot & camera dot on desktop */}
          <div className="hidden md:flex items-center justify-center gap-2 pt-2 pb-0.5 relative z-20" aria-hidden="true">
            <span className="w-12 h-1.5 rounded-full bg-[#4a3746]/80" />
            <span className="w-2 h-2 rounded-full bg-[#4a3746]/70" />
          </div>

          {/* Phone Status Bar */}
          <header className="relative z-20 flex items-center justify-between px-4 py-1.5 text-[11px] font-mono text-[#2c2129] shrink-0">
            <span className="font-semibold tabular-nums">{clockLabel}</span>

            <span className="inline-flex items-center gap-1 text-[#5e4255]">
              <Heart className="w-3 h-3 fill-[#e5598a] text-[#e5598a]" />
              <span>for {bundle.space.recipientName}</span>
            </span>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                data-testid="sfx-mute-toggle"
                onClick={onToggleSfxMute}
                aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                title={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="inline-flex items-center justify-center w-6 h-6 rounded text-[#4a3746] hover:text-[#e5598a] cursor-pointer"
              >
                {sfxMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoftTap();
                  bgSong.pause();
                  onLockPhone();
                }}
                aria-label="Lock phone"
                title="Lock phone"
                className="inline-flex items-center gap-1 text-[#4a3746] hover:text-[#e5598a] cursor-pointer"
              >
                <Lock className="w-3 h-3" />
                <span className="tabular-nums">100%</span>
              </button>
            </div>
          </header>

          {/* Persistent Background Now Playing Mini-Bar (visible when playing outside Our Song) */}
          {bgSong.isPlaying && activeApp !== 'song' && (
            <div
              data-testid="bg-now-playing-bar"
              className="relative z-20 h-10 px-3 bg-[#fff5f9]/95 border-y border-[#e3c8d6] flex items-center justify-between gap-2 shrink-0"
            >
              <button
                type="button"
                onClick={() => openApp('song')}
                className="flex-1 min-w-0 h-full inline-flex items-center gap-2 text-left cursor-pointer"
              >
                <Music className="w-3.5 h-3.5 text-[#e5598a] shrink-0" aria-hidden="true" />
                <span className="inline-flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
                  <span className="w-0.5 h-2.5 bg-[#e5598a] rounded-full animate-wave-bar" />
                  <span
                    className="w-0.5 h-3 bg-[#e5598a] rounded-full animate-wave-bar"
                    style={{ animationDelay: '140ms' }}
                  />
                  <span
                    className="w-0.5 h-2 bg-[#e5598a] rounded-full animate-wave-bar"
                    style={{ animationDelay: '260ms' }}
                  />
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#2c2129] truncate">
                  {bundle.space.songTitle}
                </span>
                <span className="font-mono text-[10px] text-[#7c6173] truncate hidden sm:inline">
                  · {bundle.space.songArtist}
                </span>
              </button>

              <button
                type="button"
                data-testid="bg-now-playing-pause"
                onClick={() => {
                  playSoftTap();
                  bgSong.pause();
                }}
                aria-label="Pause background song"
                className="w-11 h-9 rounded-md hover:bg-[#fce6ef] text-[#4a3746] inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <Pause className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeApp === null ? (
            /* HOME SCREEN */
            <div
              data-testid="phone-home-screen"
              className="relative flex-1 flex flex-col justify-between overflow-y-auto px-4 pt-1 pb-3"
            >
              <div className="absolute inset-0 pixel-dither-overlay pointer-events-none" aria-hidden="true" />

              {/* Rolling pastel Bliss hills behind app grid */}
              <svg
                viewBox="0 0 400 240"
                preserveAspectRatio="none"
                className="absolute inset-x-0 bottom-0 w-full h-[36%] pointer-events-none"
                aria-hidden="true"
              >
                <path d="M0 118 Q110 58 230 112 T400 94 L400 240 L0 240 Z" fill="#b7e287" />
                <path d="M0 150 Q160 88 300 134 T400 124 L400 240 L0 240 Z" fill="#95cf59" />
                <path d="M0 182 Q140 144 290 172 T400 162 L400 240 L0 240 Z" fill="#7fc147" />
              </svg>

              <div className="relative z-10 space-y-3">
                {/* Compact Anniversary Countdown Widget */}
                <button
                  type="button"
                  onClick={() => openApp('countdown')}
                  data-testid="home-countdown-widget"
                  className="w-full text-left rounded-2xl bg-[#fffaf8]/90 hover:bg-white border-[1.5px] border-[#4a3746] shadow-[3px_3px_0_rgba(74,55,70,0.16)] px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-transform active:scale-[0.99]"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] text-[#8a6d80] truncate">
                      {countdown.isToday
                        ? 'Happy Anniversary Today'
                        : `${formatOrdinal(countdown.upcomingAnniversaryNumber)} Anniversary · ${formatNiceDate(countdown.nextAnniversaryDate)}`}
                    </p>
                    <p className="font-serif text-lg font-semibold text-[#2c2129] leading-tight mt-0.5 truncate">
                      {bundle.space.recipientName} &amp; {bundle.space.senderName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xl font-bold text-[#8f2d56] tabular-nums leading-none">
                      {countdown.isToday ? 'Today!' : `${countdown.days}d`}
                    </p>
                    <p className="font-mono text-[9px] text-[#7c6173] mt-0.5">
                      {countdown.isToday ? 'celebrate' : 'to go'}
                    </p>
                  </div>
                </button>

                {/* 3-Column Retro App Grid (11 apps — NO Settings app; Bouquet is a regular app) */}
                <nav
                  aria-label="Keepsake phone apps"
                  className="grid grid-cols-3 gap-x-2 gap-y-2.5 pt-0.5"
                >
                  {PHONE_APPS.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      data-testid={`phone-app-${app.id}`}
                      onClick={() => openApp(app.id)}
                      className="group flex flex-col items-center justify-start gap-1 py-1 px-1 rounded-xl hover:bg-white/40 focus-visible:outline-2 focus-visible:outline-[#e5598a] cursor-pointer transition-transform active:scale-95"
                    >
                      <span className="w-[52px] h-[52px] rounded-2xl bg-[#fffaf8]/92 border-[1.5px] border-[#4a3746] shadow-[2px_2px_0_rgba(74,55,70,0.18)] flex items-center justify-center transition-transform group-hover:-translate-y-0.5">
                        {app.renderIcon('w-9 h-9')}
                      </span>
                      <span className="font-mono text-[10px] font-semibold text-[#2c2129] bg-white/75 px-1.5 py-0.5 rounded leading-tight text-center max-w-full truncate">
                        {app.label}
                      </span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* Frosted Bottom Dock */}
              <div className="relative z-10 mt-3 pt-1">
                <div className="rounded-2xl bg-[#fffaf8]/85 backdrop-blur-md border-[1.5px] border-[#4a3746] shadow-[3px_3px_0_rgba(74,55,70,0.16)] px-3 py-2 flex items-center justify-around">
                  {DOCK_IDS.map((dockId) => {
                    const item = PHONE_APPS.find((a) => a.id === dockId);
                    if (!item) return null;
                    return (
                      <button
                        key={dockId}
                        type="button"
                        onClick={() => openApp(dockId)}
                        aria-label={`Open ${item.label}`}
                        title={item.label}
                        className="w-11 h-11 rounded-xl bg-white/90 hover:bg-[#fce6ef] border border-[#4a3746]/60 flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                      >
                        {item.renderIcon('w-7 h-7')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* ACTIVE APP SCREEN */
            <div
              data-testid={`active-app-${activeApp}`}
              className="relative z-10 flex-1 flex flex-col bg-[#fffdfb] overflow-hidden animate-fade-slide-up"
            >
              {/* Sticky App Top Bar */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#f8e7ef] border-b border-[#d8c1ce] shrink-0">
                <button
                  type="button"
                  onClick={closeToHome}
                  data-testid="phone-back-home"
                  className="inline-flex items-center gap-0.5 min-h-[36px] px-2 py-1 rounded-md hover:bg-white/70 text-xs font-mono font-semibold text-[#3b2937] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Home</span>
                </button>

                <span className="font-mono text-xs font-semibold text-[#2c2129] truncate">
                  {activeMeta?.headerTitle ?? activeApp}
                </span>

                <span className="w-14 flex justify-end pr-1" aria-hidden="true">
                  {activeMeta?.renderIcon('w-5 h-5')}
                </span>
              </div>

              {/* Scrollable App Content */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden">
                {activeApp === 'letter' && (
                  <LoveLetterWindow
                    space={bundle.space}
                    user={user}
                    authBusy={authBusy}
                    onSaveLetter={onSaveLetter}
                    onSignInGoogle={onSignInGoogle}
                    onSignOut={onSignOut}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'reasons' && (
                  <ReasonsWindow
                    reasons={bundle.reasons}
                    onAddReason={onAddReason}
                    onHeartReason={onHeartReason}
                    onDeleteReason={onDeleteReason}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'memories' && (
                  <MemoriesWindow
                    memories={bundle.memories}
                    onAddMemory={onAddMemory}
                    onHeartMemory={onHeartMemory}
                    onDeleteMemory={onDeleteMemory}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'photos' && (
                  <PhotoGalleryWindow
                    photos={bundle.photos}
                    onAddPhoto={onAddPhoto}
                    onDeletePhoto={onDeletePhoto}
                  />
                )}
                {activeApp === 'song' && (
                  <OurSongApp
                    space={bundle.space}
                    bgSong={bgSong}
                    onSaveSong={onSaveSong}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'heart' && (
                  <HeartExeApp
                    recipientName={bundle.space.recipientName}
                    heartClicks={bundle.space.heartClicks}
                    onHeartClick={onHeartClick}
                    onBurstHearts={burstHearts}
                    onOpenApp={openApp}
                  />
                )}
                {activeApp === 'voice' && (
                  <VoiceMemoApp
                    voiceMemos={bundle.voiceMemos}
                    onAddVoiceMemo={onAddVoiceMemo}
                    onDeleteVoiceMemo={onDeleteVoiceMemo}
                    onPauseBackgroundSong={bgSong.pause}
                  />
                )}
                {activeApp === 'resolutions' && (
                  <ResolutionsWindow
                    resolutionYear={bundle.space.resolutionYear}
                    resolutions={bundle.resolutions}
                    onAddResolution={onAddResolution}
                    onToggleResolution={onToggleResolution}
                    onDeleteResolution={onDeleteResolution}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'countdown' && (
                  <AnniversaryWindow
                    space={bundle.space}
                    onSaveAnniversary={onSaveAnniversary}
                    onBurstHearts={burstHearts}
                  />
                )}
                {activeApp === 'bouquet' && (
                  <BouquetApp
                    bundle={bundle}
                    onOpenApp={openApp}
                    onReplayBloom={() => {
                      bgSong.pause();
                      onReplayBloom();
                    }}
                    onLockPhone={() => {
                      bgSong.pause();
                      onLockPhone();
                    }}
                  />
                )}
                {activeApp === 'map' && (
                  <MemoryMapApp
                    mapPins={bundle.mapPins}
                    photos={bundle.photos}
                    onAddMapPin={onAddMapPin}
                    onDeleteMapPin={onDeleteMapPin}
                  />
                )}
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="py-2 bg-[#fffdfb] border-t border-[#f0e3ea] flex justify-center shrink-0">
                <button
                  type="button"
                  onClick={closeToHome}
                  aria-label="Return to phone home screen"
                  className="w-28 h-1.5 rounded-full bg-[#4a3746]/35 hover:bg-[#4a3746]/65 transition-colors cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Floating Heart Burst Particles */}
      <HeartBurst particles={particles} />
    </main>
  );
};
