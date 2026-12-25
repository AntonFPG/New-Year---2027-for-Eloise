import React, { useEffect, useRef, useState } from 'react';
import { Check, Edit3, Heart, Music, Pause, Play, Trash2, Upload, X } from 'lucide-react';
import type { BackgroundSongController } from '../../hooks/useBackgroundSong';
import { uploadSongFile } from '../../services/keepsakeService';
import type { KeepsakeSpace } from '../../types';
import { playSoftTap } from '../../utils/soundEffects';
import { parseEmbedMediaLink, validateSpaceInput } from '../../utils/validation';

interface OurSongAppProps {
  space: KeepsakeSpace;
  bgSong: BackgroundSongController;
  onSaveSong: (
    patch: Pick<
      KeepsakeSpace,
      'songTitle' | 'songArtist' | 'songNote' | 'songAudioUrl' | 'songTiktokId' | 'songYoutubeId'
    >
  ) => Promise<void>;
  onBurstHearts: (x: number, y: number) => void;
}

function formatTrackTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function deriveEmbedInput(space: KeepsakeSpace): string {
  if (space.songTiktokId) {
    return `https://www.tiktok.com/player/v1/${space.songTiktokId}`;
  }
  if (space.songYoutubeId) {
    return `https://www.youtube.com/watch?v=${space.songYoutubeId}`;
  }
  return '';
}

function cleanTitleFromFilename(filename: string): string {
  return filename
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export const OurSongApp: React.FC<OurSongAppProps> = ({
  space,
  bgSong,
  onSaveSong,
  onBurstHearts,
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const [songTitle, setSongTitle] = useState(space.songTitle);
  const [songArtist, setSongArtist] = useState(space.songArtist);
  const [songNote, setSongNote] = useState(space.songNote);
  const [songAudioUrl, setSongAudioUrl] = useState(space.songAudioUrl);
  const [embedInput, setEmbedInput] = useState(() => deriveEmbedInput(space));
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSongTitle(space.songTitle);
    setSongArtist(space.songArtist);
    setSongNote(space.songNote);
    setSongAudioUrl(space.songAudioUrl);
    setEmbedInput(deriveEmbedInput(space));
  }, [
    space.songTitle,
    space.songArtist,
    space.songNote,
    space.songAudioUrl,
    space.songTiktokId,
    space.songYoutubeId,
  ]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.size > 15 * 1024 * 1024) {
      setError('Song or TikTok clip must be 15 MB or smaller.');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const uploaded = await uploadSongFile(file);
      setSongAudioUrl(uploaded.url);
      setUploadedFileName(uploaded.fileName || file.name);
      if (!songTitle.trim() || songTitle === 'La Vie En Rose (Our Slow Dance)') {
        const cleaned = cleanTitleFromFilename(file.name);
        if (cleaned) setSongTitle(cleaned);
      }
      playSoftTap();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload that audio file.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedEmbed = parseEmbedMediaLink(embedInput);
    if (parsedEmbed === null) {
      setError(
        'Paste a valid TikTok video URL (tiktok.com/@.../video/...) or YouTube link, or leave it blank.'
      );
      return;
    }

    const check = validateSpaceInput(
      {
        songTitle,
        songArtist,
        songNote,
        songAudioUrl,
        songTiktokId: parsedEmbed.kind === 'tiktok' ? parsedEmbed.id : '',
        songYoutubeId: parsedEmbed.kind === 'youtube' ? parsedEmbed.id : '',
      },
      space
    );
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    try {
      await onSaveSong({
        songTitle: check.data.songTitle,
        songArtist: check.data.songArtist,
        songNote: check.data.songNote,
        songAudioUrl: check.data.songAudioUrl,
        songTiktokId: check.data.songTiktokId,
        songYoutubeId: check.data.songYoutubeId,
      });
      playSoftTap();
      setIsEditing(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save song.');
    } finally {
      setSaving(false);
    }
  };

  const isUploadedTrack = bgSong.sourceKind === 'upload';
  const sliderMax = bgSong.duration > 0 ? bgSong.duration : 100;
  const sliderValue = bgSong.duration > 0 ? Math.min(bgSong.currentTime, bgSong.duration) : 0;

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-[11px] text-[#8a6d80]">
            {isUploadedTrack ? 'our soundtrack · uploaded audio' : 'our soundtrack · music box'}
          </p>
          <h2 className="font-serif text-2xl font-semibold text-[#2c2129] leading-tight">
            {space.songTitle}
          </h2>
          <p className="text-xs font-mono text-[#6a5263] mt-0.5">by {space.songArtist}</p>
        </div>
        <button
          type="button"
          data-testid="edit-song-btn"
          onClick={() => {
            playSoftTap();
            setIsEditing((prev) => !prev);
            setError(null);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[40px] rounded-md border border-[#dfced7] hover:bg-[#fbf2f6] text-xs font-mono text-[#5c4555] cursor-pointer shrink-0"
        >
          {isEditing ? <X className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
          <span>{isEditing ? 'Cancel' : 'Edit'}</span>
        </button>
      </div>

      {/* Single Featured Song Card */}
      <div className="retro-window-frame rounded-xl bg-gradient-to-b from-[#fff5f9] to-[#fdf1e8] p-4 space-y-4">
        <div className="flex items-center gap-4">
          {/* Spinning pastel vinyl */}
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <div
              className={`w-20 h-20 rounded-full bg-[#2c2129] border-2 border-[#4a3746] shadow-md flex items-center justify-center ${
                bgSong.isPlaying ? 'animate-vinyl-spin' : ''
              }`}
            >
              <div className="w-14 h-14 rounded-full border border-dashed border-[#695262] flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-[#f5a8c5] border border-[#4a3746] flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#fffaf5]" />
                </div>
              </div>
            </div>
            <Music className="w-4 h-4 text-[#e5598a] absolute -top-1 -right-1" aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0">
            <p className="font-serif text-xl font-semibold text-[#2c2129] truncate">
              {space.songTitle}
            </p>
            <p className="text-xs font-mono text-[#7c6173] truncate">{space.songArtist}</p>

            {/* Equalizer bars */}
            <div className="flex items-end gap-1 h-4 mt-2.5" aria-hidden="true">
              {[0.5, 0.9, 0.65, 1, 0.75, 0.85, 0.55].map((h, i) => (
                <span
                  key={i}
                  className={`w-1.5 rounded-full bg-[#e5598a] transition-all ${
                    bgSong.isPlaying ? 'animate-wave-bar' : 'opacity-40'
                  }`}
                  style={{
                    height: `${Math.round(h * 16)}px`,
                    animationDelay: `${i * 110}ms`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Scrubber & playback progress */}
        {isUploadedTrack ? (
          <div className="space-y-1.5">
            <input
              type="range"
              min={0}
              max={sliderMax}
              step={0.5}
              value={sliderValue}
              onChange={(e) => bgSong.seek(Number(e.target.value))}
              aria-label="Seek uploaded song position"
              className="w-full h-1.5 accent-[#e5598a] cursor-pointer"
            />
            <div className="flex items-center justify-between text-[10px] font-mono text-[#7c6173] tabular-nums">
              <span>{formatTrackTime(bgSong.currentTime)}</span>
              <span>
                {bgSong.isPlaying ? 'keeps playing across apps' : 'uploaded track ready'}
              </span>
              <span>{bgSong.duration > 0 ? formatTrackTime(bgSong.duration) : '--:--'}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <div className="w-full h-1.5 rounded-full bg-[#eddbe4] overflow-hidden">
              <div
                className="h-full bg-[#e5598a] transition-all duration-300"
                style={{ width: `${bgSong.isPlaying ? bgSong.lullabyProgressPct : 24}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-[#7c6173] tabular-nums">
              <span>
                {bgSong.isPlaying ? 'Playing across all apps' : 'Ready to play'}
              </span>
              <span>6/8 music box</span>
            </div>
          </div>
        )}

        {bgSong.playbackError && (
          <p
            role="alert"
            className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2"
          >
            {bgSong.playbackError}
          </p>
        )}

        {/* Primary Play/Pause + Heart */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            data-testid="our-song-play-btn"
            onClick={() => {
              playSoftTap();
              bgSong.togglePlay();
            }}
            aria-label={bgSong.isPlaying ? 'Pause our song' : 'Play our song'}
            className="retro-button flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer"
          >
            {bgSong.isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 fill-current" />
            )}
            <span>
              {bgSong.isPlaying
                ? 'Pause Song'
                : isUploadedTrack
                  ? 'Play Uploaded Song'
                  : 'Play Our Song'}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => onBurstHearts(e.clientX, e.clientY)}
            aria-label="Send hearts to our song"
            className="retro-button w-11 h-11 rounded-lg bg-white hover:bg-[#fce6ef] flex items-center justify-center text-[#e5598a] cursor-pointer shrink-0"
          >
            <Heart className="w-4 h-4 fill-[#e5598a]" />
          </button>
        </div>
      </div>

      {/* Romantic note */}
      {space.songNote && !isEditing && (
        <div className="p-3.5 rounded-lg bg-[#fffdfb] border border-[#efe1e8]">
          <p className="font-mono text-[10px] text-[#8a6d80]">why this song is ours</p>
          <p className="font-serif text-[17px] leading-relaxed text-[#392a35] mt-1">
            &ldquo;{space.songNote}&rdquo;
          </p>
        </div>
      )}

      {/* Official TikTok Player Embed */}
      {space.songTiktokId && !isEditing && (
        <div
          data-testid="tiktok-embed-container"
          className="rounded-xl overflow-hidden border-[1.5px] border-[#4a3746] bg-[#141118]"
        >
          <div className="px-3 py-1.5 bg-[#f8e7ef] border-b border-[#d8c1ce] flex items-center justify-between text-[10px] font-mono text-[#5c4555]">
            <span>TikTok video player</span>
            <span>tap play inside video</span>
          </div>
          <iframe
            title={`${space.songTitle} on TikTok`}
            src={`https://www.tiktok.com/player/v1/${space.songTiktokId}?description=1`}
            className="w-full h-[380px] border-0 bg-[#141118]"
            allow="encrypted-media *;"
            allowFullScreen
          />
        </div>
      )}

      {/* Official YouTube Player Embed */}
      {space.songYoutubeId && !isEditing && (
        <div
          data-testid="youtube-embed-container"
          className="rounded-xl overflow-hidden border-[1.5px] border-[#4a3746] bg-[#141118]"
        >
          <iframe
            title={`${space.songTitle} by ${space.songArtist}`}
            src={`https://www.youtube-nocookie.com/embed/${space.songYoutubeId}`}
            className="w-full aspect-video border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {/* Edit Song Form (Upload Audio/TikTok MP4 + TikTok/YouTube Embed) */}
      {isEditing && (
        <form
          onSubmit={handleSave}
          className="p-3.5 rounded-lg bg-[#fff8fb] border border-[#e5ced9] space-y-3"
        >
          <p className="font-mono text-xs font-semibold text-[#4a3544]">Customize Our Song</p>
          {error && (
            <p
              role="alert"
              className="text-xs font-medium text-[#b42352] bg-[#fff0f4] border border-[#f5c2d1] rounded px-3 py-2"
            >
              {error}
            </p>
          )}

          {/* Upload saved audio or downloaded TikTok MP4 */}
          <div className="p-3 rounded-lg bg-white border border-[#e3ced9] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-semibold text-[#3f2c3a]">
                Upload Song or Saved TikTok Clip
              </span>
              {songAudioUrl && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTap();
                    setSongAudioUrl('');
                    setUploadedFileName('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-[#a33a62] hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Remove file</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              id="song-file-upload"
              data-testid="song-file-input"
              type="file"
              accept="audio/*,video/mp4,video/webm,.mp3,.m4a,.wav,.ogg,.mp4,.webm"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2 rounded-md border border-dashed border-[#c99cb2] bg-[#fff6fa] hover:bg-[#fceaf2] text-xs font-mono font-semibold text-[#4a3544] cursor-pointer disabled:opacity-60"
            >
              <Upload className="w-4 h-4 text-[#d4608c]" />
              <span>
                {uploading
                  ? 'Uploading audio...'
                  : songAudioUrl
                    ? 'Replace uploaded audio / TikTok clip'
                    : 'Choose MP3, M4A, WAV, or saved TikTok MP4'}
              </span>
            </button>

            <p className="text-[11px] font-mono text-[#7c6173] leading-snug">
              {songAudioUrl
                ? `Attached: ${uploadedFileName || 'Uploaded song ready to play in background'}`
                : 'Uploaded songs keep playing continuously while browsing every phone app (up to 15 MB).'}
            </p>
          </div>

          <div>
            <label htmlFor="song-embed-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              TikTok or YouTube Link (optional)
            </label>
            <input
              id="song-embed-input"
              data-testid="song-embed-input"
              type="text"
              value={embedInput}
              onChange={(e) => setEmbedInput(e.target.value)}
              placeholder="https://www.tiktok.com/@user/video/... or YouTube URL"
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
            <p className="text-[10px] font-mono text-[#8a6d80] mt-1">
              Paste a full TikTok video URL to embed the official TikTok player, or a YouTube link.
            </p>
          </div>

          <div>
            <label htmlFor="song-title-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Song Title
            </label>
            <input
              id="song-title-input"
              type="text"
              value={songTitle}
              onChange={(e) => setSongTitle(e.target.value)}
              maxLength={120}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div>
            <label htmlFor="song-artist-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Artist
            </label>
            <input
              id="song-artist-input"
              type="text"
              value={songArtist}
              onChange={(e) => setSongArtist(e.target.value)}
              maxLength={120}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div>
            <label htmlFor="song-note-input" className="block text-xs font-mono text-[#6b5364] mb-1">
              Memory / Note
            </label>
            <textarea
              id="song-note-input"
              value={songNote}
              onChange={(e) => setSongNote(e.target.value)}
              rows={2}
              maxLength={320}
              className="w-full rounded-md border border-[#d6c2ce] bg-white px-3 py-2 text-sm text-[#2c2129] focus:outline-none focus:border-[#d4608c]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              data-testid="save-song-btn"
              disabled={saving || uploading}
              className="retro-button inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-md bg-[#f5c2d7] hover:bg-[#efafc9] text-xs font-mono font-semibold text-[#2c2129] cursor-pointer disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Song'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
