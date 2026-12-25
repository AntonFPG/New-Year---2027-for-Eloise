import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeResolutionStats,
  isSafeAudioUrl,
  isSafeImageUrl,
  isSafeSongMediaUrl,
  isValidId,
  parseEmbedMediaLink,
  parseTiktokId,
  parseYoutubeId,
  validateMapPinInput,
  validateMemoryInput,
  validatePhotoInput,
  validateResolutionInput,
  validateSpaceInput,
  validateVoiceMemoInput,
} from './validation';
import { createSeedBundle } from '../data/seedData';

test('isValidId enforces alphanumeric/dash/underscore and max 128 chars', () => {
  assert.equal(isValidId('mem_123-abc'), true);
  assert.equal(isValidId(''), false);
  assert.equal(isValidId('bad id with spaces'), false);
  assert.equal(isValidId('bad$id!'), false);
  assert.equal(isValidId('a'.repeat(129)), false);
});

test('isSafeImageUrl allows https, local generated assets, and uploads, while blocking javascript/data URIs', () => {
  assert.equal(isSafeImageUrl('https://example.com/photo.jpg'), true);
  assert.equal(isSafeImageUrl('/src/assets/images/photo_sunset_coast_1798176145931.jpg'), true);
  assert.equal(isSafeImageUrl('/uploads/upload_abc123.jpg'), true);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageUrl('/uploads/../../etc/passwd'), false);
});

test('isSafeAudioUrl allows empty string and local audio uploads while rejecting scripts and traversal', () => {
  assert.equal(isSafeAudioUrl(''), true);
  assert.equal(isSafeAudioUrl('/uploads/audio_abc123.webm'), true);
  assert.equal(isSafeAudioUrl('/uploads/audio_clip99.mp4'), true);
  assert.equal(isSafeAudioUrl('javascript:alert(1)'), false);
  assert.equal(isSafeAudioUrl('/uploads/../../etc/passwd'), false);
});

test('parseYoutubeId extracts 11-char ID from standard URLs, short links, and raw IDs', () => {
  assert.equal(parseYoutubeId(''), '');
  assert.equal(parseYoutubeId('2Vv-BfVoq4g'), '2Vv-BfVoq4g');
  assert.equal(parseYoutubeId('https://www.youtube.com/watch?v=2Vv-BfVoq4g'), '2Vv-BfVoq4g');
  assert.equal(parseYoutubeId('https://youtu.be/2Vv-BfVoq4g?t=12'), '2Vv-BfVoq4g');
  assert.equal(parseYoutubeId('not-a-valid-youtube-link'), null);
});

test('isSafeSongMediaUrl allows uploaded song audio/mp4 paths and blocks unsafe schemes/traversal', () => {
  assert.equal(isSafeSongMediaUrl(''), true);
  assert.equal(isSafeSongMediaUrl('/uploads/song_abc123.mp3'), true);
  assert.equal(isSafeSongMediaUrl('/uploads/song_abc-123.mp4'), true);
  assert.equal(isSafeSongMediaUrl('/uploads/song_abc_123.m4a'), true);
  assert.equal(isSafeSongMediaUrl('/uploads/song_test.wav'), true);
  assert.equal(isSafeSongMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeSongMediaUrl('/uploads/../../etc/passwd'), false);
  assert.equal(isSafeSongMediaUrl('https://evil.example/song.mp3'), false);
});

test('parseTiktokId extracts numeric video ID from TikTok URLs and player links', () => {
  assert.equal(parseTiktokId(''), '');
  assert.equal(
    parseTiktokId('https://www.tiktok.com/@our_songs/video/7456789012345678901?is_from_webapp=1'),
    '7456789012345678901'
  );
  assert.equal(
    parseTiktokId('https://www.tiktok.com/player/v1/7456789012345678901'),
    '7456789012345678901'
  );
  assert.equal(parseTiktokId('7456789012345678901'), '7456789012345678901');
  assert.equal(parseTiktokId('https://vm.tiktok.com/shortlink'), null);
  assert.equal(parseTiktokId('https://example.com/video/7456789012345678901'), null);
});

test('parseEmbedMediaLink auto-detects TikTok vs YouTube and rejects invalid URLs', () => {
  assert.deepEqual(parseEmbedMediaLink(''), { kind: 'empty', id: '' });
  assert.deepEqual(
    parseEmbedMediaLink('https://www.tiktok.com/@wife/video/7456789012345678901'),
    { kind: 'tiktok', id: '7456789012345678901' }
  );
  assert.deepEqual(
    parseEmbedMediaLink('https://youtu.be/2Vv-BfVoq4g'),
    { kind: 'youtube', id: '2Vv-BfVoq4g' }
  );
  assert.equal(parseEmbedMediaLink('https://evil.example/embed'), null);
});

test('validateMemoryInput rejects missing required fields and invalid categories', () => {
  const emptyTitle = validateMemoryInput({
    title: '   ',
    dateLabel: 'June 2025',
    category: 'Trips',
    story: 'A lovely trip.',
  });
  assert.equal(emptyTitle.ok, false);

  const valid = validateMemoryInput({
    title: 'Coastal walk',
    dateLabel: 'June 2025',
    location: 'Big Sur',
    category: 'Trips',
    story: 'Golden sunset over the cliffs.',
  });
  assert.equal(valid.ok, true);
});

test('validatePhotoInput rejects unsafe imageUrl and generates default fileName', () => {
  const unsafe = validatePhotoInput({
    title: 'Test',
    caption: 'Caption',
    dateLabel: 'May 2025',
    imageUrl: 'javascript:alert(1)',
  });
  assert.equal(unsafe.ok, false);

  const safe = validatePhotoInput({
    title: 'Kyoto Rain',
    caption: 'Walking under lanterns',
    dateLabel: 'Oct 2025',
    location: 'Kyoto',
    imageUrl: '/uploads/upload_test123.jpg',
  });
  assert.equal(safe.ok, true);
  if (safe.ok) {
    assert.equal(safe.data.fileName, 'kyoto_rain.jpg');
  }
});

test('validateSpaceInput validates anniversary date, song fields, and heartClicks', () => {
  const seed = createSeedBundle().space;
  const badDate = validateSpaceInput({ anniversaryDate: 'not-a-date' }, seed);
  assert.equal(badDate.ok, false);

  const good = validateSpaceInput(
    {
      recipientName: 'Clara',
      anniversaryDate: '2020-09-12',
      weddingYear: 2020,
      songTitle: 'Perfect',
      songArtist: 'Ed Sheeran',
      songAudioUrl: '/uploads/song_clip123.mp4',
      songTiktokId: '7456789012345678901',
      heartClicks: 42,
    },
    seed
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.data.recipientName, 'Clara');
    assert.equal(good.data.weddingYear, 2020);
    assert.equal(good.data.songAudioUrl, '/uploads/song_clip123.mp4');
    assert.equal(good.data.songTiktokId, '7456789012345678901');
    assert.equal(good.data.heartClicks, 42);
  }

  const badSongAudio = validateSpaceInput({ songAudioUrl: 'javascript:alert(1)' }, seed);
  assert.equal(badSongAudio.ok, false);
});

test('validateVoiceMemoInput validates title, duration, and safe audioUrl', () => {
  const badUrl = validateVoiceMemoInput({
    title: 'Bad memo',
    durationSec: 12,
    audioUrl: 'javascript:alert(1)',
  });
  assert.equal(badUrl.ok, false);

  const good = validateVoiceMemoInput({
    title: 'Good morning',
    dateLabel: 'May 1, 2026',
    durationSec: 16,
    audioUrl: '/uploads/audio_123.webm',
    note: 'Have the best day!',
  });
  assert.equal(good.ok, true);
});

test('validateMapPinInput clamps coordinates and rejects unsafe photo URLs', () => {
  const badPhoto = validateMapPinInput({
    placeName: 'Nowhere',
    dateLabel: 'May 2025',
    caption: 'Invalid photo',
    photoUrl: 'javascript:alert(1)',
    xPercent: 50,
    yPercent: 50,
  });
  assert.equal(badPhoto.ok, false);

  const good = validateMapPinInput({
    placeName: 'Big Sur',
    dateLabel: 'June 2025',
    caption: 'Golden hour walk',
    photoUrl: '/src/assets/images/photo_sunset_coast_1798176145931.jpg',
    xPercent: 25,
    yPercent: 40,
  });
  assert.equal(good.ok, true);
});

test('validateResolutionInput and computeResolutionStats compute accurate progress', () => {
  const bad = validateResolutionInput({ title: '', category: 'Adventures', proposedBy: 'Together' });
  assert.equal(bad.ok, false);

  const list = createSeedBundle().resolutions;
  const stats = computeResolutionStats(list);
  assert.equal(stats.total, 5);
  assert.equal(stats.completed, 1);
  assert.equal(stats.percent, 20);
});
