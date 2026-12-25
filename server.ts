import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createSeedBundle } from './src/data/seedData';
import type {
  KeepsakeBundle,
  MapPinEntry,
  MemoryEntry,
  PhotoEntry,
  ReasonEntry,
  ResolutionEntry,
  VoiceMemoEntry,
} from './src/types';
import {
  isValidId,
  validateMapPinInput,
  validateMemoryInput,
  validatePhotoInput,
  validateReasonInput,
  validateResolutionInput,
  validateSpaceInput,
  validateVoiceMemoInput,
} from './src/utils/validation';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'keepsake-store.json');
const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB
const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_SONG_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_AUDIO_MIME: Record<string, string> = {
  'audio/webm': '.webm',
  'audio/ogg': '.ogg',
  'audio/mp4': '.mp4',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
};

const ALLOWED_SONG_MIME: Record<string, string> = {
  'audio/mpeg': '.mp3',
  'audio/mp3': '.mp3',
  'audio/mp4': '.m4a',
  'audio/x-m4a': '.m4a',
  'audio/aac': '.m4a',
  'audio/wav': '.wav',
  'audio/x-wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

function matchesSongMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === '.mp3') {
    const isId3 = buffer[0] === 0x49 && buffer[1] === 0x44 && buffer[2] === 0x33;
    const isFrameSync = buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0;
    return isId3 || isFrameSync;
  }
  if (ext === '.mp4' || ext === '.m4a') {
    // ISO Base Media container ('ftyp' at byte offset 4)
    return (
      buffer[4] === 0x66 &&
      buffer[5] === 0x74 &&
      buffer[6] === 0x79 &&
      buffer[7] === 0x70
    );
  }
  if (ext === '.wav') {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x41 &&
      buffer[10] === 0x56 &&
      buffer[11] === 0x45
    );
  }
  if (ext === '.ogg') {
    return buffer[0] === 0x4f && buffer[1] === 0x67 && buffer[2] === 0x67 && buffer[3] === 0x53;
  }
  if (ext === '.webm') {
    return buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3;
  }
  return false;
}

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function hydrateWithDefaults(raw: Partial<KeepsakeBundle>): KeepsakeBundle {
  const seed = createSeedBundle();
  return {
    space: {
      ...seed.space,
      ...(raw.space ?? {}),
    },
    memories: Array.isArray(raw.memories) ? raw.memories : seed.memories,
    photos: Array.isArray(raw.photos) ? raw.photos : seed.photos,
    resolutions: Array.isArray(raw.resolutions) ? raw.resolutions : seed.resolutions,
    reasons: Array.isArray(raw.reasons) ? raw.reasons : seed.reasons,
    voiceMemos: Array.isArray(raw.voiceMemos) ? raw.voiceMemos : seed.voiceMemos,
    mapPins: Array.isArray(raw.mapPins) ? raw.mapPins : seed.mapPins,
  };
}

function readStore(): KeepsakeBundle {
  ensureDirectories();
  if (!fs.existsSync(STORE_PATH)) {
    const seeded = createSeedBundle();
    writeStore(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<KeepsakeBundle>;
    if (!parsed || !parsed.space) {
      const seeded = createSeedBundle();
      writeStore(seeded);
      return seeded;
    }
    return hydrateWithDefaults(parsed);
  } catch {
    const seeded = createSeedBundle();
    writeStore(seeded);
    return seeded;
  }
}

function writeStore(bundle: KeepsakeBundle): void {
  ensureDirectories();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(bundle, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function generateDocId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '8mb' }));

  ensureDirectories();
  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/keepsake', (_req, res) => {
    res.json(readStore());
  });

  app.put('/api/space', (req, res) => {
    const store = readStore();
    if (req.body?.action === 'heartClick') {
      store.space = {
        ...store.space,
        heartClicks: Math.min(1_000_000, store.space.heartClicks + 1),
      };
      writeStore(store);
      res.json(store.space);
      return;
    }
    const outcome = validateSpaceInput(req.body ?? {}, store.space);
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    store.space = outcome.data;
    writeStore(store);
    res.json(store.space);
  });

  // Memories CRUD
  app.post('/api/memories', (req, res) => {
    const outcome = validateMemoryInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: MemoryEntry = {
      id: generateDocId('mem'),
      ...outcome.data,
      hearts: 1,
    };
    store.memories = [entry, ...store.memories];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.patch('/api/memories/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid memory ID.' });
      return;
    }
    const store = readStore();
    const index = store.memories.findIndex((m) => m.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Memory not found.' });
      return;
    }
    const existing = store.memories[index];
    if (req.body?.action === 'heart') {
      const updated: MemoryEntry = {
        ...existing,
        hearts: Math.min(100000, existing.hearts + 1),
      };
      store.memories[index] = updated;
      writeStore(store);
      res.json(updated);
      return;
    }
    const outcome = validateMemoryInput({
      title: req.body?.title ?? existing.title,
      dateLabel: req.body?.dateLabel ?? existing.dateLabel,
      location: req.body?.location ?? existing.location,
      category: req.body?.category ?? existing.category,
      story: req.body?.story ?? existing.story,
    });
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const updated: MemoryEntry = { ...existing, ...outcome.data };
    store.memories[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/memories/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid memory ID.' });
      return;
    }
    const store = readStore();
    const next = store.memories.filter((m) => m.id !== id);
    if (next.length === store.memories.length) {
      res.status(404).json({ error: 'Memory not found.' });
      return;
    }
    store.memories = next;
    writeStore(store);
    res.status(204).end();
  });

  // Safe image upload endpoint
  app.post('/api/uploads', (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only JPEG, PNG, and WebP images are supported.' });
      return;
    }
    const mime = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIME[mime];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported image format.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
      res.status(400).json({ error: 'Image must be smaller than 4 MB.' });
      return;
    }
    const safeFileName = `upload_${crypto.randomUUID().replace(/-/g, '')}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    ensureDirectories();
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${safeFileName}`, fileName: safeFileName });
  });

  // Safe audio upload endpoint for Voice Memo recordings
  app.post('/api/audio-uploads', (req, res) => {
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(audio\/(?:webm|ogg|mp4|mpeg|wav))(?:;codecs=[^;]+)?;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only WebM, OGG, MP4, MP3, or WAV audio files are supported.' });
      return;
    }
    const mime = match[1].toLowerCase();
    const ext = ALLOWED_AUDIO_MIME[mime];
    if (!ext) {
      res.status(400).json({ error: 'Unsupported audio format.' });
      return;
    }
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_AUDIO_BYTES) {
      res.status(400).json({ error: 'Voice memo must be smaller than 5 MB.' });
      return;
    }
    const safeFileName = `audio_${crypto.randomUUID().replace(/-/g, '')}${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    ensureDirectories();
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${safeFileName}` });
  });

  // Safe song upload endpoint (MP3, M4A, WAV, OGG, WebM, and saved TikTok MP4 clips up to 15 MB)
  app.post(
    '/api/song-uploads',
    express.raw({
      limit: '16mb',
      type: Object.keys(ALLOWED_SONG_MIME),
    }),
    (req, res) => {
      const rawContentType = String(req.headers['content-type'] ?? '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const ext = ALLOWED_SONG_MIME[rawContentType];
      if (!ext) {
        res.status(400).json({
          error: 'Please upload an MP3, M4A, WAV, OGG, WebM, or saved TikTok MP4 file.',
        });
        return;
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Uploaded song file is empty.' });
        return;
      }
      if (req.body.length > MAX_SONG_BYTES) {
        res.status(400).json({ error: 'Song file must be smaller than 15 MB.' });
        return;
      }
      if (!matchesSongMagicBytes(req.body, ext)) {
        res.status(400).json({
          error: 'File content does not match a valid audio or MP4 clip.',
        });
        return;
      }
      const safeFileName = `song_${crypto.randomUUID().replace(/-/g, '')}${ext}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }
      ensureDirectories();
      fs.writeFileSync(targetPath, req.body);
      res.status(201).json({ url: `/uploads/${safeFileName}`, fileName: safeFileName });
    }
  );

  // Photos CRUD
  app.post('/api/photos', (req, res) => {
    const outcome = validatePhotoInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: PhotoEntry = { id: generateDocId('photo'), ...outcome.data };
    store.photos = [...store.photos, entry];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.delete('/api/photos/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid photo ID.' });
      return;
    }
    const store = readStore();
    const next = store.photos.filter((p) => p.id !== id);
    if (next.length === store.photos.length) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }
    store.photos = next;
    writeStore(store);
    res.status(204).end();
  });

  // Resolutions CRUD
  app.post('/api/resolutions', (req, res) => {
    const outcome = validateResolutionInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: ResolutionEntry = { id: generateDocId('res'), ...outcome.data };
    store.resolutions = [entry, ...store.resolutions];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.patch('/api/resolutions/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid resolution ID.' });
      return;
    }
    const store = readStore();
    const index = store.resolutions.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Resolution not found.' });
      return;
    }
    const existing = store.resolutions[index];
    if (typeof req.body?.completed === 'boolean' && Object.keys(req.body).length === 1) {
      const updated: ResolutionEntry = { ...existing, completed: req.body.completed };
      store.resolutions[index] = updated;
      writeStore(store);
      res.json(updated);
      return;
    }
    const outcome = validateResolutionInput({
      title: req.body?.title ?? existing.title,
      notes: req.body?.notes ?? existing.notes,
      category: req.body?.category ?? existing.category,
      proposedBy: req.body?.proposedBy ?? existing.proposedBy,
      completed: typeof req.body?.completed === 'boolean' ? req.body.completed : existing.completed,
      targetYear: req.body?.targetYear ?? existing.targetYear,
    });
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const updated: ResolutionEntry = { ...existing, ...outcome.data };
    store.resolutions[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/resolutions/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid resolution ID.' });
      return;
    }
    const store = readStore();
    const next = store.resolutions.filter((r) => r.id !== id);
    if (next.length === store.resolutions.length) {
      res.status(404).json({ error: 'Resolution not found.' });
      return;
    }
    store.resolutions = next;
    writeStore(store);
    res.status(204).end();
  });

  // Reasons CRUD
  app.post('/api/reasons', (req, res) => {
    const outcome = validateReasonInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: ReasonEntry = { id: generateDocId('reason'), ...outcome.data, hearts: 1 };
    store.reasons = [entry, ...store.reasons];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.patch('/api/reasons/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid reason ID.' });
      return;
    }
    const store = readStore();
    const index = store.reasons.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({ error: 'Reason not found.' });
      return;
    }
    const existing = store.reasons[index];
    const updated: ReasonEntry = {
      ...existing,
      hearts: Math.min(100000, existing.hearts + 1),
    };
    store.reasons[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  app.delete('/api/reasons/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid reason ID.' });
      return;
    }
    const store = readStore();
    const next = store.reasons.filter((r) => r.id !== id);
    if (next.length === store.reasons.length) {
      res.status(404).json({ error: 'Reason not found.' });
      return;
    }
    store.reasons = next;
    writeStore(store);
    res.status(204).end();
  });

  // Voice Memos CRUD
  app.post('/api/voice-memos', (req, res) => {
    const outcome = validateVoiceMemoInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: VoiceMemoEntry = { id: generateDocId('voice'), ...outcome.data };
    store.voiceMemos = [entry, ...store.voiceMemos];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.delete('/api/voice-memos/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid voice memo ID.' });
      return;
    }
    const store = readStore();
    const next = store.voiceMemos.filter((v) => v.id !== id);
    if (next.length === store.voiceMemos.length) {
      res.status(404).json({ error: 'Voice memo not found.' });
      return;
    }
    store.voiceMemos = next;
    writeStore(store);
    res.status(204).end();
  });

  // Memory Map Pins CRUD
  app.post('/api/map-pins', (req, res) => {
    const outcome = validateMapPinInput(req.body ?? {});
    if (!outcome.ok) {
      res.status(400).json({ error: outcome.error });
      return;
    }
    const store = readStore();
    const entry: MapPinEntry = { id: generateDocId('pin'), ...outcome.data };
    store.mapPins = [...store.mapPins, entry];
    writeStore(store);
    res.status(201).json(entry);
  });

  app.delete('/api/map-pins/:id', (req, res) => {
    const { id } = req.params;
    if (!isValidId(id)) {
      res.status(400).json({ error: 'Invalid map pin ID.' });
      return;
    }
    const store = readStore();
    const next = store.mapPins.filter((p) => p.id !== id);
    if (next.length === store.mapPins.length) {
      res.status(404).json({ error: 'Map pin not found.' });
      return;
    }
    store.mapPins = next;
    writeStore(store);
    res.status(204).end();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Memory Phone server listening on http://localhost:${PORT}`);
  });
}

void startServer();
