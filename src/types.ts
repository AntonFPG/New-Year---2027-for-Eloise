export type MemoryCategory = 'Trips' | 'Date Nights' | 'Everyday Magic' | 'Milestones';

export type ResolutionCategory = 'Adventures' | 'Home' | 'Date Nights' | 'Growth';

export type ProposedBy = 'Together' | 'Husband' | 'Wife';

export interface KeepsakeSpace {
  recipientName: string;
  senderName: string;
  letterTitle: string;
  letterBody: string;
  letterSignOff: string;
  anniversaryDate: string; // YYYY-MM-DD
  weddingYear: number;
  anniversaryNote: string;
  resolutionYear: number;
  songTitle: string;
  songArtist: string;
  songNote: string;
  songAudioUrl: string; // Optional uploaded song/TikTok clip (/uploads/song_...)
  songTiktokId: string; // Optional 15-22 digit TikTok video ID
  songYoutubeId: string; // Optional 11-char YouTube video ID
  heartClicks: number;
}

export interface MemoryEntry {
  id: string;
  title: string;
  dateLabel: string;
  location: string;
  category: MemoryCategory;
  story: string;
  hearts: number;
}

export interface PhotoEntry {
  id: string;
  fileName: string;
  title: string;
  caption: string;
  dateLabel: string;
  location: string;
  imageUrl: string;
}

export interface ResolutionEntry {
  id: string;
  title: string;
  notes: string;
  category: ResolutionCategory;
  proposedBy: ProposedBy;
  completed: boolean;
  targetYear: number;
}

export interface ReasonEntry {
  id: string;
  text: string;
  hearts: number;
}

export interface VoiceMemoEntry {
  id: string;
  title: string;
  dateLabel: string;
  durationSec: number;
  note: string;
  audioUrl: string; // empty string uses built-in romantic chime playback
}

export interface MapPinEntry {
  id: string;
  placeName: string;
  dateLabel: string;
  caption: string;
  xPercent: number; // 8..92
  yPercent: number; // 10..88
  photoUrl: string;
}

export interface KeepsakeBundle {
  space: KeepsakeSpace;
  memories: MemoryEntry[];
  photos: PhotoEntry[];
  resolutions: ResolutionEntry[];
  reasons: ReasonEntry[];
  voiceMemos: VoiceMemoEntry[];
  mapPins: MapPinEntry[];
}

export type AppStage = 'bloom' | 'lock' | 'phone';

export type PhoneAppId =
  | 'letter'
  | 'reasons'
  | 'memories'
  | 'photos'
  | 'song'
  | 'heart'
  | 'voice'
  | 'resolutions'
  | 'countdown'
  | 'bouquet'
  | 'map';
