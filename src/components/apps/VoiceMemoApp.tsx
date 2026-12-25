import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Plus, Square, Trash2, X } from 'lucide-react';
import type { VoiceMemoEntry } from '../../types';
import { uploadAudioDataUrl } from '../../services/keepsakeService';
import { playSoftTap } from '../../utils/soundEffects';
import { validateVoiceMemoInput } from '../../utils/validation';

interface VoiceMemoAppProps {
  voiceMemos: VoiceMemoEntry[];
  onAddVoiceMemo: (input: Omit<VoiceMemoEntry, 'id'>) => Promise<void>;
  onDeleteVoiceMemo: (id: string) => Promise<void>;
  onPauseBackgroundSong?: () => void;
}

const WAVEFORM_BARS = [
  0.28, 0.45, 0.72, 0.52, 0.88, 0.64, 0.95, 0.58, 0.82, 0.42, 0.76, 0.9, 0.55, 0.68, 0.84, 0.48,
  0.74, 0.6, 0.4, 0.66, 0.5, 0.34,
];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export const VoiceMemoApp: React.FC<VoiceMemoAppProps> = ({
  voiceMemos,
  onAddVoiceMemo,
  onDeleteVoiceMemo,
  onPauseBackgroundSong,
}) => {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [showRecorder, setShowRecorder] = useState(false);

  // Recorder state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const synthTimerRef = useRef<number | null>(null);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);

  const stopPlayback = () => {
    setPlayingId(null);
    setElapsedSec(0);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
      audioElRef.current = null;
    }
    if (synthTimerRef.current !== null) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (recordIntervalRef.current !== null) {
        window.clearInterval(recordIntervalRef.current);
      }
      if (synthCtxRef.current) {
        void synthCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  const playChimeStep = (step: number) => {
    const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25, 392.0];
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!synthCtxRef.current && AudioCtx) {
        synthCtxRef.current = new AudioCtx();
      }
      const ctx = synthCtxRef.current;
      if (!ctx) return;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[step % notes.length], ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.75);
    } catch {
      // Visual waveform playback still runs cleanly without audio device.
    }
  };

  const togglePlayMemo = (memo: VoiceMemoEntry) => {
    playSoftTap();
    if (playingId === memo.id) {
      stopPlayback();
      return;
    }
    onPauseBackgroundSong?.();
    stopPlayback();
    setPlayingId(memo.id);
    setElapsedSec(0);

    if (memo.audioUrl) {
      const el = new Audio(memo.audioUrl);
      audioElRef.current = el;
      el.ontimeupdate = () => setElapsedSec(el.currentTime);
      el.onended = () => stopPlayback();
      el.onerror = () => stopPlayback();
      void el.play().catch(() => stopPlayback());
    } else {
      // Built-in warm keepsake voice-box chime for the seeded memo
      let tick = 0;
      playChimeStep(0);
      synthTimerRef.current = window.setInterval(() => {
        tick += 1;
        setElapsedSec(tick);
        if (tick % 2 === 0) {
          playChimeStep(tick / 2);
        }
        if (tick >= memo.durationSec) {
          stopPlayback();
        }
      }, 1000);
    }
  };

  const startRecording = async () => {
    setError(null);
    onPauseBackgroundSong?.();
    playSoftTap();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Microphone recording is unavailable in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (recordIntervalRef.current !== null) {
          window.clearInterval(recordIntervalRef.current);
          recordIntervalRef.current = null;
        }
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size === 0) return;
        setUploading(true);
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error('Could not read recording.'));
            reader.readAsDataURL(blob);
          });
          const uploaded = await uploadAudioDataUrl(dataUrl);
          setRecordedAudioUrl(uploaded.url);
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Unable to upload recording.');
        } finally {
          setUploading(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      setRecordedAudioUrl('');
      recordIntervalRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setError('Microphone permission was declined. You can still save a written voice-note card below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const handleSaveMemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const check = validateVoiceMemoInput({
      title,
      dateLabel: today,
      durationSec: Math.max(4, recordSeconds || 12),
      audioUrl: recordedAudioUrl,
      note,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onAddVoiceMemo(check.data);
      setTitle('');
      setNote('');
      setRecordedAudioUrl('');
      setRecordSeconds(0);
      setShowRecorder(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save voice memo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-[11px] text-[#8a6d80]">
            {voiceMemos.length} recorded {voiceMemos.length === 1 ? 'keepsake' : 'keepsakes'}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] leading-tight">
            Voice Memos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowRecorder((prev) => !prev);
            setError(null);
          }}
          className="retro-button inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-md bg-[#fce0ec] hover:bg-[#f7cbe0] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer shrink-0"
        >
          {showRecorder ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{showRecorder ? 'Close' : 'Record'}</span>
        </button>
      </div>

      {/* Recorder Drawer */}
      {showRecorder && (
        <form
          onSubmit={handleSaveMemo}
          className="p-3.5 rounded-xl bg-[#fff8fb] border border-[#e6ceda] space-y-3"
        >
          <p className="font-mono text-xs font-semibold text-[#4a3544]">New Voice Memo</p>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 p-3 rounded-lg bg-white border border-[#e6d4de]">
            {recording ? (
              <button
                type="button"
                onClick={stopRecording}
                className="retro-button inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-[#e5598a] text-white text-xs font-mono font-semibold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop ({formatClock(recordSeconds)})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void startRecording()}
                disabled={uploading}
                className="retro-button inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-[#f5c2d7] hover:bg-[#efafc9] text-[#2c2129] text-xs font-mono font-semibold cursor-pointer disabled:opacity-60"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : recordedAudioUrl ? 'Re-record' : 'Start Mic'}</span>
              </button>
            )}

            <span className="font-mono text-[11px] text-[#7c6173] tabular-nums">
              {recordedAudioUrl
                ? `Clip ready · ${formatClock(recordSeconds || 4)}`
                : recording
                  ? 'Listening...'
                  : 'Optional audio'}
            </span>
          </div>

          <div>
            <label htmlFor="memo-title-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Title
            </label>
            <input
              id="memo-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Good morning love note"
              maxLength={120}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div>
            <label htmlFor="memo-note-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Transcript / Note
            </label>
            <textarea
              id="memo-note-input"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              maxLength={400}
              placeholder="Write what you whispered in this memo..."
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving || uploading || recording}
              className="retro-button min-h-[40px] px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Memo'}
            </button>
          </div>
        </form>
      )}

      {/* Voice Memo Cards matching the video's pink button + dotted waveform */}
      {voiceMemos.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-[#e1cdd7] rounded-xl">
          <p className="font-serif text-lg text-[#5e4757]">No voice memos yet.</p>
          <p className="text-xs text-[#8a6d80] mt-1">Tap Record above to leave a sweet voice note.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {voiceMemos.map((memo) => {
            const isPlaying = playingId === memo.id;
            const progressRatio = isPlaying
              ? Math.min(1, elapsedSec / Math.max(1, memo.durationSec))
              : 0;
            const activeBars = Math.round(progressRatio * WAVEFORM_BARS.length);

            return (
              <article
                key={memo.id}
                className="retro-window-frame rounded-xl bg-[#fffdfb] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg font-semibold text-[#2c2129] leading-snug truncate">
                      {memo.title}
                    </h3>
                    <p className="font-mono text-[10px] text-[#84677a]">
                      {memo.dateLabel} · {memo.audioUrl ? 'Voice recording' : 'Music-box chime'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (isPlaying) stopPlayback();
                      void onDeleteVoiceMemo(memo.id);
                    }}
                    aria-label={`Delete voice memo "${memo.title}"`}
                    className="p-1.5 rounded-md text-[#9a7e90] hover:text-[#b42352] hover:bg-[#fff0f4] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Pink Circular Play Button + Dotted Waveform */}
                <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#fff4f8] border border-[#f2d3e1]">
                  <button
                    type="button"
                    onClick={() => togglePlayMemo(memo)}
                    aria-label={isPlaying ? `Pause ${memo.title}` : `Play ${memo.title}`}
                    className="w-11 h-11 rounded-full bg-[#e5598a] hover:bg-[#d64579] border-2 border-[#4a3746] text-white flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-[3px] h-7" aria-hidden="true">
                      {WAVEFORM_BARS.map((heightFactor, i) => {
                        const lit = isPlaying && i <= activeBars;
                        return (
                          <span
                            key={i}
                            className={`w-[3px] rounded-full transition-colors ${
                              lit ? 'bg-[#e5598a]' : 'bg-[#dfc1cf]'
                            } ${isPlaying ? 'animate-wave-bar' : ''}`}
                            style={{
                              height: `${Math.round(heightFactor * 26)}px`,
                              animationDelay: `${(i % 6) * 100}ms`,
                            }}
                          />
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#7c6173] tabular-nums">
                      <span>{formatClock(isPlaying ? elapsedSec : 0)}</span>
                      <span>{formatClock(memo.durationSec)}</span>
                    </div>
                  </div>
                </div>

                {memo.note && (
                  <p className="text-xs text-[#4a3746] leading-relaxed">{memo.note}</p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
