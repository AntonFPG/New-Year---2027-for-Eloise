import type {
  KeepsakeSpace,
  MapPinEntry,
  MemoryCategory,
  MemoryEntry,
  PhotoEntry,
  ProposedBy,
  ReasonEntry,
  ResolutionCategory,
  ResolutionEntry,
  VoiceMemoEntry,
} from '../types';
import { parseDateOnly } from './countdown';

export const ALLOWED_MEMORY_CATEGORIES: readonly MemoryCategory[] = [
  'Trips',
  'Date Nights',
  'Everyday Magic',
  'Milestones',
];

export const ALLOWED_RESOLUTION_CATEGORIES: readonly ResolutionCategory[] = [
  'Adventures',
  'Home',
  'Date Nights',
  'Growth',
];

export const ALLOWED_PROPOSED_BY: readonly ProposedBy[] = ['Together', 'Husband', 'Wife'];

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  recipientNameMax: 80,
  senderNameMax: 80,
  letterTitleMax: 120,
  letterBodyMax: 8000,
  letterSignOffMax: 120,
  anniversaryNoteMax: 400,
  songTitleMax: 120,
  songArtistMax: 100,
  songNoteMax: 400,
  youtubeIdPattern: /^[a-zA-Z0-9_\-]{11}$/,
  tiktokIdPattern: /^[0-9]{15,22}$/,
  memoryTitleMax: 120,
  dateLabelMax: 40,
  locationMax: 100,
  memoryStoryMax: 1200,
  photoFileNameMax: 80,
  photoTitleMax: 120,
  photoCaptionMax: 400,
  photoUrlMax: 2048,
  resolutionTitleMax: 160,
  resolutionNotesMax: 400,
  reasonTextMax: 320,
  voiceTitleMax: 100,
  voiceNoteMax: 320,
  placeNameMax: 100,
  pinCaptionMax: 320,
} as const;

export function isValidId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= FIELD_LIMITS.idMax &&
    FIELD_LIMITS.idPattern.test(id)
  );
}

export function isSafeImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length < 1 || trimmed.length > FIELD_LIMITS.photoUrlMax) return false;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return (
    /^https:\/\/.+$/i.test(trimmed) ||
    /^http:\/\/localhost:\d+\/.+$/i.test(trimmed) ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_\-\.]+$/.test(trimmed) ||
    /^\/uploads\/[a-zA-Z0-9_\-\.]+$/.test(trimmed)
  );
}

export function isSafeAudioUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > FIELD_LIMITS.photoUrlMax) return false;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^\/uploads\/audio_[a-zA-Z0-9_\-\.]+\.(webm|mp4|m4a|mp3|ogg|wav)$/.test(trimmed);
}

export function isSafeSongMediaUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed === '') return true;
  if (trimmed.length > FIELD_LIMITS.photoUrlMax) return false;
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return false;
  return /^\/uploads\/song_[a-zA-Z0-9_\-\.]+\.(mp3|m4a|mp4|wav|ogg|webm)$/.test(trimmed);
}

/**
 * Extracts a safe 11-char YouTube video ID from a URL or bare video ID.
 * Returns '' for empty input, or null if input is malformed/unsafe.
 */
export function parseYoutubeId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (FIELD_LIMITS.youtubeIdPattern.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = parsed.pathname.replace(/^\//, '').split('/')[0] ?? '';
    } else if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v') ?? '';
      } else if (parsed.pathname.startsWith('/embed/')) {
        candidate = parsed.pathname.split('/')[2] ?? '';
      } else if (parsed.pathname.startsWith('/shorts/')) {
        candidate = parsed.pathname.split('/')[2] ?? '';
      }
    }
    return FIELD_LIMITS.youtubeIdPattern.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

/**
 * Extracts a safe numeric TikTok video ID (15-22 digits) from a standard TikTok URL or bare ID.
 * Returns '' for empty input, or null if input is malformed/unsafe.
 */
export function parseTiktokId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (FIELD_LIMITS.tiktokIdPattern.test(trimmed)) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    if (host !== 'tiktok.com' && host !== 'm.tiktok.com') return null;
    const videoMatch = /\/(?:video|player\/v1|v)\/([0-9]{15,22})(?:\.html|\/|$)/.exec(parsed.pathname);
    if (!videoMatch) return null;
    return FIELD_LIMITS.tiktokIdPattern.test(videoMatch[1]) ? videoMatch[1] : null;
  } catch {
    return null;
  }
}

export function parseEmbedMediaLink(
  raw: string
): { kind: 'tiktok' | 'youtube' | 'empty'; id: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: 'empty', id: '' };
  const tiktokId = parseTiktokId(trimmed);
  if (tiktokId) return { kind: 'tiktok', id: tiktokId };
  const youtubeId = parseYoutubeId(trimmed);
  if (youtubeId) return { kind: 'youtube', id: youtubeId };
  return null;
}

export function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export interface ValidationResult<T> {
  ok: true;
  data: T;
}

export interface ValidationError {
  ok: false;
  error: string;
}

export type ValidationOutcome<T> = ValidationResult<T> | ValidationError;

export function validateSpaceInput(
  input: Partial<KeepsakeSpace>,
  fallback?: KeepsakeSpace
): ValidationOutcome<KeepsakeSpace> {
  const recipientName = cleanText(
    input.recipientName ?? fallback?.recipientName,
    FIELD_LIMITS.recipientNameMax
  );
  const senderName = cleanText(
    input.senderName ?? fallback?.senderName,
    FIELD_LIMITS.senderNameMax
  );
  const letterTitle = cleanText(
    input.letterTitle ?? fallback?.letterTitle,
    FIELD_LIMITS.letterTitleMax
  );
  const letterBody = cleanText(
    input.letterBody ?? fallback?.letterBody,
    FIELD_LIMITS.letterBodyMax
  );
  const letterSignOff = cleanText(
    input.letterSignOff ?? fallback?.letterSignOff,
    FIELD_LIMITS.letterSignOffMax
  );
  const anniversaryDate = cleanText(input.anniversaryDate ?? fallback?.anniversaryDate, 10);
  const anniversaryNote = cleanText(
    input.anniversaryNote ?? fallback?.anniversaryNote ?? '',
    FIELD_LIMITS.anniversaryNoteMax
  );
  const weddingYear = Math.round(Number(input.weddingYear ?? fallback?.weddingYear));
  const resolutionYear = Math.round(Number(input.resolutionYear ?? fallback?.resolutionYear));
  const songTitle = cleanText(
    input.songTitle ?? fallback?.songTitle ?? 'Perfect',
    FIELD_LIMITS.songTitleMax
  );
  const songArtist = cleanText(
    input.songArtist ?? fallback?.songArtist ?? 'Ed Sheeran',
    FIELD_LIMITS.songArtistMax
  );
  const songNote = cleanText(
    input.songNote ?? fallback?.songNote ?? '',
    FIELD_LIMITS.songNoteMax
  );
  const rawAudioUrl =
    typeof input.songAudioUrl === 'string'
      ? input.songAudioUrl
      : (fallback?.songAudioUrl ?? '');
  const songAudioUrl = cleanText(rawAudioUrl, FIELD_LIMITS.photoUrlMax);
  const rawTiktok =
    typeof input.songTiktokId === 'string'
      ? input.songTiktokId
      : (fallback?.songTiktokId ?? '');
  const songTiktokId = parseTiktokId(rawTiktok);
  const rawYt =
    typeof input.songYoutubeId === 'string'
      ? input.songYoutubeId
      : (fallback?.songYoutubeId ?? '');
  const songYoutubeId = parseYoutubeId(rawYt);
  const heartClicks = Math.max(
    0,
    Math.min(1_000_000, Math.round(Number(input.heartClicks ?? fallback?.heartClicks ?? 0)))
  );

  if (!recipientName) return { ok: false, error: 'Recipient name is required.' };
  if (!senderName) return { ok: false, error: 'Sender name is required.' };
  if (!letterTitle) return { ok: false, error: 'Letter title is required.' };
  if (!letterBody) return { ok: false, error: 'Love letter text cannot be empty.' };
  if (!letterSignOff) return { ok: false, error: 'Letter sign-off is required.' };
  if (!parseDateOnly(anniversaryDate)) {
    return { ok: false, error: 'Please enter a valid anniversary date (YYYY-MM-DD).' };
  }
  if (!Number.isInteger(weddingYear) || weddingYear < 1950 || weddingYear > 2100) {
    return { ok: false, error: 'Wedding year must be between 1950 and 2100.' };
  }
  if (!Number.isInteger(resolutionYear) || resolutionYear < 2020 || resolutionYear > 2100) {
    return { ok: false, error: 'Resolution year must be between 2020 and 2100.' };
  }
  if (!songTitle) return { ok: false, error: 'Song title is required.' };
  if (!songArtist) return { ok: false, error: 'Song artist is required.' };
  if (!isSafeSongMediaUrl(songAudioUrl)) {
    return { ok: false, error: 'Invalid uploaded song file path.' };
  }
  if (songTiktokId === null) {
    return { ok: false, error: 'Please paste a full TikTok video link (tiktok.com/@.../video/...) or leave blank.' };
  }
  if (songYoutubeId === null) {
    return { ok: false, error: 'Please enter a valid YouTube link or leave it blank.' };
  }

  return {
    ok: true,
    data: {
      recipientName,
      senderName,
      letterTitle,
      letterBody,
      letterSignOff,
      anniversaryDate,
      weddingYear,
      anniversaryNote,
      resolutionYear,
      songTitle,
      songArtist,
      songNote,
      songAudioUrl,
      songTiktokId,
      songYoutubeId,
      heartClicks,
    },
  };
}

export function validateMemoryInput(
  input: Partial<Omit<MemoryEntry, 'id' | 'hearts'>>
): ValidationOutcome<Omit<MemoryEntry, 'id' | 'hearts'>> {
  const title = cleanText(input.title, FIELD_LIMITS.memoryTitleMax);
  const dateLabel = cleanText(input.dateLabel, FIELD_LIMITS.dateLabelMax);
  const location = cleanText(input.location ?? '', FIELD_LIMITS.locationMax);
  const story = cleanText(input.story, FIELD_LIMITS.memoryStoryMax);
  const category = input.category;

  if (!title) return { ok: false, error: 'Memory title is required.' };
  if (!dateLabel) return { ok: false, error: 'Memory date is required.' };
  if (!story) return { ok: false, error: 'Memory story is required.' };
  if (!category || !ALLOWED_MEMORY_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid memory category.' };
  }

  return {
    ok: true,
    data: { title, dateLabel, location, category, story },
  };
}

export function validatePhotoInput(
  input: Partial<Omit<PhotoEntry, 'id'>>
): ValidationOutcome<Omit<PhotoEntry, 'id'>> {
  const title = cleanText(input.title, FIELD_LIMITS.photoTitleMax);
  const caption = cleanText(input.caption, FIELD_LIMITS.photoCaptionMax);
  const dateLabel = cleanText(input.dateLabel, FIELD_LIMITS.dateLabelMax);
  const location = cleanText(input.location ?? '', FIELD_LIMITS.locationMax);
  const imageUrl = cleanText(input.imageUrl, FIELD_LIMITS.photoUrlMax);
  const rawFileName = cleanText(input.fileName, FIELD_LIMITS.photoFileNameMax);
  const fileName =
    rawFileName ||
    `${title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 32) || 'memory_photo'}.jpg`;

  if (!title) return { ok: false, error: 'Photo title is required.' };
  if (!caption) return { ok: false, error: 'Photo caption is required.' };
  if (!dateLabel) return { ok: false, error: 'Photo date is required.' };
  if (!isSafeImageUrl(imageUrl)) {
    return {
      ok: false,
      error: 'Please upload an image or provide a valid https:// photo URL.',
    };
  }

  return {
    ok: true,
    data: { fileName, title, caption, dateLabel, location, imageUrl },
  };
}

export function validateResolutionInput(
  input: Partial<Omit<ResolutionEntry, 'id'>>
): ValidationOutcome<Omit<ResolutionEntry, 'id'>> {
  const title = cleanText(input.title, FIELD_LIMITS.resolutionTitleMax);
  const notes = cleanText(input.notes ?? '', FIELD_LIMITS.resolutionNotesMax);
  const category = input.category;
  const proposedBy = input.proposedBy;
  const completed = Boolean(input.completed);
  const targetYear = Math.round(Number(input.targetYear ?? 2027));

  if (!title) return { ok: false, error: 'Resolution title is required.' };
  if (!category || !ALLOWED_RESOLUTION_CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid category.' };
  }
  if (!proposedBy || !ALLOWED_PROPOSED_BY.includes(proposedBy)) {
    return { ok: false, error: 'Please select who suggested this resolution.' };
  }
  if (!Number.isInteger(targetYear) || targetYear < 2020 || targetYear > 2100) {
    return { ok: false, error: 'Target year must be between 2020 and 2100.' };
  }

  return {
    ok: true,
    data: { title, notes, category, proposedBy, completed, targetYear },
  };
}

export function validateReasonInput(
  input: Partial<Omit<ReasonEntry, 'id' | 'hearts'>>
): ValidationOutcome<Omit<ReasonEntry, 'id' | 'hearts'>> {
  const text = cleanText(input.text, FIELD_LIMITS.reasonTextMax);
  if (!text) return { ok: false, error: 'Please write a short reason.' };
  return { ok: true, data: { text } };
}

export function validateVoiceMemoInput(
  input: Partial<Omit<VoiceMemoEntry, 'id'>>
): ValidationOutcome<Omit<VoiceMemoEntry, 'id'>> {
  const title = cleanText(input.title, FIELD_LIMITS.voiceTitleMax);
  const dateLabel = cleanText(input.dateLabel ?? 'Today', FIELD_LIMITS.dateLabelMax);
  const note = cleanText(input.note ?? '', FIELD_LIMITS.voiceNoteMax);
  const audioUrl = cleanText(input.audioUrl ?? '', FIELD_LIMITS.photoUrlMax);
  const durationSec = Math.max(1, Math.min(600, Math.round(Number(input.durationSec ?? 16))));

  if (!title) return { ok: false, error: 'Voice memo title is required.' };
  if (!dateLabel) return { ok: false, error: 'Date label is required.' };
  if (!isSafeAudioUrl(audioUrl)) {
    return { ok: false, error: 'Invalid voice memo audio source.' };
  }

  return {
    ok: true,
    data: { title, dateLabel, durationSec, note, audioUrl },
  };
}

export function validateMapPinInput(
  input: Partial<Omit<MapPinEntry, 'id'>>
): ValidationOutcome<Omit<MapPinEntry, 'id'>> {
  const placeName = cleanText(input.placeName, FIELD_LIMITS.placeNameMax);
  const dateLabel = cleanText(input.dateLabel, FIELD_LIMITS.dateLabelMax);
  const caption = cleanText(input.caption, FIELD_LIMITS.pinCaptionMax);
  const photoUrl = cleanText(input.photoUrl ?? '', FIELD_LIMITS.photoUrlMax);
  const xPercent = Math.max(8, Math.min(92, Math.round(Number(input.xPercent ?? 50))));
  const yPercent = Math.max(10, Math.min(88, Math.round(Number(input.yPercent ?? 50))));

  if (!placeName) return { ok: false, error: 'Place name is required.' };
  if (!dateLabel) return { ok: false, error: 'Date is required.' };
  if (!caption) return { ok: false, error: 'Memory caption is required.' };
  if (photoUrl !== '' && !isSafeImageUrl(photoUrl)) {
    return { ok: false, error: 'Please use a valid photo URL or leave blank.' };
  }

  return {
    ok: true,
    data: { placeName, dateLabel, caption, xPercent, yPercent, photoUrl },
  };
}

export function computeResolutionStats(resolutions: ResolutionEntry[]): {
  total: number;
  completed: number;
  percent: number;
} {
  const total = resolutions.length;
  const completed = resolutions.filter((item) => item.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, percent };
}
