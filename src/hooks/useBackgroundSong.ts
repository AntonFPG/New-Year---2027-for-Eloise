import { useCallback, useEffect, useRef, useState } from 'react';

// Gentle romantic 6/8 lullaby chord progression in G major (frequencies in Hz)
const LULLABY_SEQUENCE: Array<{ note: number; harmony?: number; duration: number }> = [
  { note: 392.0, harmony: 196.0, duration: 0.55 }, // G4 + G3
  { note: 493.88, duration: 0.45 }, // B4
  { note: 587.33, duration: 0.5 }, // D5
  { note: 659.25, harmony: 246.94, duration: 0.7 }, // E5 + B3
  { note: 587.33, duration: 0.5 }, // D5
  { note: 493.88, duration: 0.5 }, // B4
  { note: 523.25, harmony: 261.63, duration: 0.65 }, // C5 + C4
  { note: 659.25, duration: 0.5 }, // E5
  { note: 783.99, duration: 0.55 }, // G5
  { note: 659.25, harmony: 293.66, duration: 0.7 }, // E5 + D4
  { note: 587.33, duration: 0.55 }, // D5
  { note: 440.0, duration: 0.55 }, // A4
  { note: 493.88, harmony: 196.0, duration: 0.75 }, // B4 + G3
  { note: 392.0, duration: 0.65 }, // G4
];

export interface BackgroundSongController {
  isPlaying: boolean;
  sourceKind: 'upload' | 'lullaby';
  currentTime: number;
  duration: number;
  lullabyProgressPct: number;
  playbackError: string | null;
  togglePlay: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
}

export function useBackgroundSong(songAudioUrl: string): BackgroundSongController {
  const hasUpload = Boolean(songAudioUrl && songAudioUrl.trim());
  const sourceKind: 'upload' | 'lullaby' = hasUpload ? 'upload' : 'lullaby';

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  // Use a persistent detached HTMLVideoElement (playsInline) so MP4 TikTok clips
  // as well as MP3, M4A, WAV, OGG, and WebM all decode audio smoothly across browsers.
  const mediaElRef = useRef<HTMLVideoElement | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const synthPlayingRef = useRef(false);
  const stepIndexRef = useRef(0);

  const stopSynth = useCallback(() => {
    synthPlayingRef.current = false;
    if (synthTimerRef.current !== null) {
      window.clearTimeout(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  }, []);

  const pauseMedia = useCallback(() => {
    const el = mediaElRef.current;
    if (el && !el.paused) {
      el.pause();
    }
  }, []);

  const pause = useCallback(() => {
    stopSynth();
    pauseMedia();
    setIsPlaying(false);
  }, [stopSynth, pauseMedia]);

  // Keep detached HTMLVideoElement synced to songAudioUrl
  useEffect(() => {
    setPlaybackError(null);
    if (!hasUpload) {
      if (mediaElRef.current) {
        mediaElRef.current.pause();
        mediaElRef.current.removeAttribute('src');
        mediaElRef.current.load();
      }
      setCurrentTime(0);
      setDuration(0);
      return;
    }

    stopSynth();
    let el = mediaElRef.current;
    if (!el) {
      el = document.createElement('video');
      el.playsInline = true;
      el.preload = 'metadata';
      el.loop = true;
      mediaElRef.current = el;
    }

    const handleTimeUpdate = () => {
      if (!mediaElRef.current) return;
      setCurrentTime(mediaElRef.current.currentTime || 0);
    };
    const handleLoadedMetadata = () => {
      if (!mediaElRef.current) return;
      const dur = mediaElRef.current.duration;
      setDuration(Number.isFinite(dur) ? dur : 0);
    };
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);
    const handleError = () => {
      setIsPlaying(false);
      setPlaybackError('Could not play that audio file. Try uploading an MP3, M4A, WAV, or MP4.');
    };

    el.addEventListener('timeupdate', handleTimeUpdate);
    el.addEventListener('loadedmetadata', handleLoadedMetadata);
    el.addEventListener('durationchange', handleLoadedMetadata);
    el.addEventListener('pause', handlePause);
    el.addEventListener('play', handlePlay);
    el.addEventListener('error', handleError);

    const wasPlaying = !el.paused;
    el.src = songAudioUrl;
    el.load();
    setCurrentTime(0);
    setDuration(0);
    if (wasPlaying) {
      void el.play().catch(() => setIsPlaying(false));
    } else {
      setIsPlaying(false);
    }

    return () => {
      el?.removeEventListener('timeupdate', handleTimeUpdate);
      el?.removeEventListener('loadedmetadata', handleLoadedMetadata);
      el?.removeEventListener('durationchange', handleLoadedMetadata);
      el?.removeEventListener('pause', handlePause);
      el?.removeEventListener('play', handlePlay);
      el?.removeEventListener('error', handleError);
    };
  }, [songAudioUrl, hasUpload, stopSynth]);

  // Clean up everything on unmount
  useEffect(() => {
    return () => {
      stopSynth();
      if (mediaElRef.current) {
        mediaElRef.current.pause();
        mediaElRef.current.removeAttribute('src');
        mediaElRef.current = null;
      }
      if (synthCtxRef.current) {
        void synthCtxRef.current.close().catch(() => undefined);
        synthCtxRef.current = null;
      }
    };
  }, [stopSynth]);

  const playTone = (ctx: AudioContext, freq: number, gainPeak: number, dur: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.4);
  };

  const scheduleLullabyStep = useCallback((idx: number) => {
    if (!synthPlayingRef.current) return;
    const wrapped = idx % LULLABY_SEQUENCE.length;
    const item = LULLABY_SEQUENCE[wrapped];
    stepIndexRef.current = wrapped;
    setStepIndex(wrapped);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!synthCtxRef.current && AudioCtx) {
        synthCtxRef.current = new AudioCtx();
      }
      const ctx = synthCtxRef.current;
      if (ctx) {
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        playTone(ctx, item.note, 0.1, item.duration);
        if (item.harmony) {
          playTone(ctx, item.harmony, 0.055, item.duration * 1.2);
        }
      }
    } catch {
      // Headless or audio-restricted environments still advance the player cleanly
    }

    synthTimerRef.current = window.setTimeout(() => {
      scheduleLullabyStep(wrapped + 1);
    }, item.duration * 1000);
  }, []);

  const togglePlay = useCallback(() => {
    setPlaybackError(null);
    if (hasUpload) {
      const el = mediaElRef.current;
      if (!el) return;
      if (!el.paused) {
        el.pause();
        setIsPlaying(false);
      } else {
        stopSynth();
        void el
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setPlaybackError('Tap play again to start your song.');
          });
      }
      return;
    }

    if (synthPlayingRef.current) {
      stopSynth();
      setIsPlaying(false);
    } else {
      pauseMedia();
      synthPlayingRef.current = true;
      setIsPlaying(true);
      scheduleLullabyStep(stepIndexRef.current);
    }
  }, [hasUpload, pauseMedia, scheduleLullabyStep, stopSynth]);

  const seek = useCallback(
    (seconds: number) => {
      if (!hasUpload || !mediaElRef.current) return;
      const clamped = Math.max(0, Math.min(seconds, mediaElRef.current.duration || seconds));
      mediaElRef.current.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [hasUpload]
  );

  const lullabyProgressPct = Math.round(((stepIndex + 1) / LULLABY_SEQUENCE.length) * 100);

  return {
    isPlaying,
    sourceKind,
    currentTime,
    duration,
    lullabyProgressPct,
    playbackError,
    togglePlay,
    pause,
    seek,
  };
}
