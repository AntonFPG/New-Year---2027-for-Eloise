import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createSeedBundle } from '../data/seedData';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  KeepsakeBundle,
  KeepsakeSpace,
  MapPinEntry,
  MemoryEntry,
  PhotoEntry,
  ReasonEntry,
  ResolutionEntry,
  VoiceMemoEntry,
} from '../types';
import {
  validateMapPinInput,
  validateMemoryInput,
  validatePhotoInput,
  validateReasonInput,
  validateResolutionInput,
  validateSpaceInput,
  validateVoiceMemoInput,
} from '../utils/validation';

function makeClientId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function uploadPhotoDataUrl(dataUrl: string): Promise<{ url: string; fileName: string }> {
  return apiJson<{ url: string; fileName: string }>('/api/uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export async function uploadAudioDataUrl(dataUrl: string): Promise<{ url: string }> {
  return apiJson<{ url: string }>('/api/audio-uploads', {
    method: 'POST',
    body: JSON.stringify({ dataUrl }),
  });
}

export async function uploadSongFile(file: File): Promise<{ url: string; fileName: string }> {
  const mime = (file.type || 'audio/mpeg').split(';')[0].trim().toLowerCase();
  const response = await fetch('/api/song-uploads', {
    method: 'POST',
    headers: {
      'Content-Type': mime,
    },
    body: file,
  });
  if (!response.ok) {
    let message = `Upload failed (${response.status})`;
    try {
      const body = (await response.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // ignore non-JSON body
    }
    throw new Error(message);
  }
  return (await response.json()) as { url: string; fileName: string };
}

// ---------------- Express Full-Stack Store ----------------

export async function loadServerBundle(): Promise<KeepsakeBundle> {
  return apiJson<KeepsakeBundle>('/api/keepsake');
}

export async function updateServerSpace(patch: Partial<KeepsakeSpace>): Promise<KeepsakeSpace> {
  return apiJson<KeepsakeSpace>('/api/space', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function incrementServerHeartClicks(): Promise<KeepsakeSpace> {
  return apiJson<KeepsakeSpace>('/api/space', {
    method: 'PUT',
    body: JSON.stringify({ action: 'heartClick' }),
  });
}

export async function addServerMemory(input: Omit<MemoryEntry, 'id' | 'hearts'>): Promise<MemoryEntry> {
  return apiJson<MemoryEntry>('/api/memories', { method: 'POST', body: JSON.stringify(input) });
}

export async function heartServerMemory(id: string): Promise<MemoryEntry> {
  return apiJson<MemoryEntry>(`/api/memories/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'heart' }),
  });
}

export async function deleteServerMemory(id: string): Promise<void> {
  await apiJson<void>(`/api/memories/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addServerPhoto(input: Omit<PhotoEntry, 'id'>): Promise<PhotoEntry> {
  return apiJson<PhotoEntry>('/api/photos', { method: 'POST', body: JSON.stringify(input) });
}

export async function deleteServerPhoto(id: string): Promise<void> {
  await apiJson<void>(`/api/photos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addServerResolution(input: Omit<ResolutionEntry, 'id'>): Promise<ResolutionEntry> {
  return apiJson<ResolutionEntry>('/api/resolutions', { method: 'POST', body: JSON.stringify(input) });
}

export async function toggleServerResolution(id: string, completed: boolean): Promise<ResolutionEntry> {
  return apiJson<ResolutionEntry>(`/api/resolutions/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  });
}

export async function deleteServerResolution(id: string): Promise<void> {
  await apiJson<void>(`/api/resolutions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addServerReason(input: Omit<ReasonEntry, 'id' | 'hearts'>): Promise<ReasonEntry> {
  return apiJson<ReasonEntry>('/api/reasons', { method: 'POST', body: JSON.stringify(input) });
}

export async function heartServerReason(id: string): Promise<ReasonEntry> {
  return apiJson<ReasonEntry>(`/api/reasons/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'heart' }),
  });
}

export async function deleteServerReason(id: string): Promise<void> {
  await apiJson<void>(`/api/reasons/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addServerVoiceMemo(input: Omit<VoiceMemoEntry, 'id'>): Promise<VoiceMemoEntry> {
  return apiJson<VoiceMemoEntry>('/api/voice-memos', { method: 'POST', body: JSON.stringify(input) });
}

export async function deleteServerVoiceMemo(id: string): Promise<void> {
  await apiJson<void>(`/api/voice-memos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function addServerMapPin(input: Omit<MapPinEntry, 'id'>): Promise<MapPinEntry> {
  return apiJson<MapPinEntry>('/api/map-pins', { method: 'POST', body: JSON.stringify(input) });
}

export async function deleteServerMapPin(id: string): Promise<void> {
  await apiJson<void>(`/api/map-pins/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ---------------- Firebase Firestore Cloud Sync ----------------

async function seedFirestoreSpaceIfEmpty(uid: string, initialBundle?: KeepsakeBundle): Promise<KeepsakeBundle> {
  const base = initialBundle ?? createSeedBundle();
  const spacePath = `spaces/${uid}`;
  const spaceRef = doc(db, 'spaces', uid);

  try {
    const validatedSpace = validateSpaceInput(base.space);
    if (!validatedSpace.ok) throw new Error(validatedSpace.error);

    await setDoc(spaceRef, {
      ownerId: uid,
      ...validatedSpace.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const batch = writeBatch(db);
    for (const mem of base.memories.slice(0, 8)) {
      batch.set(doc(db, 'spaces', uid, 'memories', mem.id), {
        ownerId: uid,
        title: mem.title,
        dateLabel: mem.dateLabel,
        location: mem.location,
        category: mem.category,
        story: mem.story,
        hearts: Math.max(0, Math.round(mem.hearts)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const photo of base.photos.slice(0, 8)) {
      batch.set(doc(db, 'spaces', uid, 'photos', photo.id), {
        ownerId: uid,
        fileName: photo.fileName,
        title: photo.title,
        caption: photo.caption,
        dateLabel: photo.dateLabel,
        location: photo.location,
        imageUrl: photo.imageUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const resItem of base.resolutions.slice(0, 8)) {
      batch.set(doc(db, 'spaces', uid, 'resolutions', resItem.id), {
        ownerId: uid,
        title: resItem.title,
        notes: resItem.notes,
        category: resItem.category,
        proposedBy: resItem.proposedBy,
        completed: Boolean(resItem.completed),
        targetYear: Math.round(resItem.targetYear),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const reason of base.reasons.slice(0, 8)) {
      batch.set(doc(db, 'spaces', uid, 'reasons', reason.id), {
        ownerId: uid,
        text: reason.text,
        hearts: Math.max(0, Math.round(reason.hearts)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const memo of base.voiceMemos.slice(0, 5)) {
      batch.set(doc(db, 'spaces', uid, 'voiceMemos', memo.id), {
        ownerId: uid,
        title: memo.title,
        dateLabel: memo.dateLabel,
        durationSec: Math.round(memo.durationSec),
        note: memo.note,
        audioUrl: memo.audioUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const pin of base.mapPins.slice(0, 8)) {
      batch.set(doc(db, 'spaces', uid, 'mapPins', pin.id), {
        ownerId: uid,
        placeName: pin.placeName,
        dateLabel: pin.dateLabel,
        caption: pin.caption,
        xPercent: Math.round(pin.xPercent),
        yPercent: Math.round(pin.yPercent),
        photoUrl: pin.photoUrl,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return base;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, spacePath);
  }
}

export async function loadFirestoreBundle(
  uid: string,
  fallbackSeed?: KeepsakeBundle
): Promise<KeepsakeBundle> {
  const spacePath = `spaces/${uid}`;
  let spaceSnap;
  try {
    spaceSnap = await getDoc(doc(db, 'spaces', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, spacePath);
  }

  if (!spaceSnap.exists()) {
    return seedFirestoreSpaceIfEmpty(uid, fallbackSeed);
  }

  const seed = createSeedBundle();
  const spaceRaw = spaceSnap.data();
  const space: KeepsakeSpace = {
    recipientName: String(spaceRaw.recipientName ?? seed.space.recipientName),
    senderName: String(spaceRaw.senderName ?? seed.space.senderName),
    letterTitle: String(spaceRaw.letterTitle ?? seed.space.letterTitle),
    letterBody: String(spaceRaw.letterBody ?? seed.space.letterBody),
    letterSignOff: String(spaceRaw.letterSignOff ?? seed.space.letterSignOff),
    anniversaryDate: String(spaceRaw.anniversaryDate ?? seed.space.anniversaryDate),
    weddingYear: Number(spaceRaw.weddingYear ?? seed.space.weddingYear),
    anniversaryNote: String(spaceRaw.anniversaryNote ?? seed.space.anniversaryNote),
    resolutionYear: Number(spaceRaw.resolutionYear ?? seed.space.resolutionYear),
    songTitle: String(spaceRaw.songTitle ?? seed.space.songTitle),
    songArtist: String(spaceRaw.songArtist ?? seed.space.songArtist),
    songNote: String(spaceRaw.songNote ?? seed.space.songNote),
    songAudioUrl: String(spaceRaw.songAudioUrl ?? ''),
    songTiktokId: String(spaceRaw.songTiktokId ?? ''),
    songYoutubeId: String(spaceRaw.songYoutubeId ?? ''),
    heartClicks: Number(spaceRaw.heartClicks ?? seed.space.heartClicks),
  };

  try {
    const [memSnap, photoSnap, resSnap, reasonSnap, voiceSnap, pinSnap] = await Promise.all([
      getDocs(query(collection(db, `spaces/${uid}/memories`), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, `spaces/${uid}/photos`), where('ownerId', '==', uid), orderBy('createdAt', 'asc'), limit(50))),
      getDocs(query(collection(db, `spaces/${uid}/resolutions`), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, `spaces/${uid}/reasons`), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(50))),
      getDocs(query(collection(db, `spaces/${uid}/voiceMemos`), where('ownerId', '==', uid), orderBy('createdAt', 'desc'), limit(30))),
      getDocs(query(collection(db, `spaces/${uid}/mapPins`), where('ownerId', '==', uid), orderBy('createdAt', 'asc'), limit(30))),
    ]);

    return {
      space,
      memories: memSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          dateLabel: String(data.dateLabel ?? ''),
          location: String(data.location ?? ''),
          category: data.category,
          story: String(data.story ?? ''),
          hearts: Number(data.hearts ?? 0),
        };
      }),
      photos: photoSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          fileName: String(data.fileName ?? `${d.id}.jpg`),
          title: String(data.title ?? ''),
          caption: String(data.caption ?? ''),
          dateLabel: String(data.dateLabel ?? ''),
          location: String(data.location ?? ''),
          imageUrl: String(data.imageUrl ?? ''),
        };
      }),
      resolutions: resSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          notes: String(data.notes ?? ''),
          category: data.category,
          proposedBy: data.proposedBy,
          completed: Boolean(data.completed),
          targetYear: Number(data.targetYear ?? 2027),
        };
      }),
      reasons: reasonSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          text: String(data.text ?? ''),
          hearts: Number(data.hearts ?? 0),
        };
      }),
      voiceMemos: voiceSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          dateLabel: String(data.dateLabel ?? ''),
          durationSec: Number(data.durationSec ?? 16),
          note: String(data.note ?? ''),
          audioUrl: String(data.audioUrl ?? ''),
        };
      }),
      mapPins: pinSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          placeName: String(data.placeName ?? ''),
          dateLabel: String(data.dateLabel ?? ''),
          caption: String(data.caption ?? ''),
          xPercent: Number(data.xPercent ?? 50),
          yPercent: Number(data.yPercent ?? 50),
          photoUrl: String(data.photoUrl ?? ''),
        };
      }),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, spacePath);
  }
}

export async function updateFirestoreLetter(
  uid: string,
  current: KeepsakeSpace,
  letterPatch: Pick<KeepsakeSpace, 'recipientName' | 'senderName' | 'letterTitle' | 'letterBody' | 'letterSignOff'>
): Promise<KeepsakeSpace> {
  const outcome = validateSpaceInput(letterPatch, current);
  if (!outcome.ok) throw new Error(outcome.error);
  try {
    await updateDoc(doc(db, 'spaces', uid), {
      recipientName: outcome.data.recipientName,
      senderName: outcome.data.senderName,
      letterTitle: outcome.data.letterTitle,
      letterBody: outcome.data.letterBody,
      letterSignOff: outcome.data.letterSignOff,
      updatedAt: serverTimestamp(),
    });
    return outcome.data;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}`);
  }
}

export async function updateFirestoreAnniversary(
  uid: string,
  current: KeepsakeSpace,
  patch: Pick<KeepsakeSpace, 'anniversaryDate' | 'weddingYear' | 'anniversaryNote'>
): Promise<KeepsakeSpace> {
  const outcome = validateSpaceInput(patch, current);
  if (!outcome.ok) throw new Error(outcome.error);
  try {
    await updateDoc(doc(db, 'spaces', uid), {
      anniversaryDate: outcome.data.anniversaryDate,
      weddingYear: outcome.data.weddingYear,
      anniversaryNote: outcome.data.anniversaryNote,
      updatedAt: serverTimestamp(),
    });
    return outcome.data;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}`);
  }
}

export async function updateFirestoreSong(
  uid: string,
  current: KeepsakeSpace,
  patch: Pick<
    KeepsakeSpace,
    'songTitle' | 'songArtist' | 'songNote' | 'songAudioUrl' | 'songTiktokId' | 'songYoutubeId'
  >
): Promise<KeepsakeSpace> {
  const outcome = validateSpaceInput(patch, current);
  if (!outcome.ok) throw new Error(outcome.error);
  try {
    await updateDoc(doc(db, 'spaces', uid), {
      songTitle: outcome.data.songTitle,
      songArtist: outcome.data.songArtist,
      songNote: outcome.data.songNote,
      songAudioUrl: outcome.data.songAudioUrl,
      songTiktokId: outcome.data.songTiktokId,
      songYoutubeId: outcome.data.songYoutubeId,
      updatedAt: serverTimestamp(),
    });
    return outcome.data;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}`);
  }
}

export async function incrementFirestoreHeartClicks(
  uid: string,
  current: KeepsakeSpace
): Promise<KeepsakeSpace> {
  const nextClicks = Math.min(1_000_000, current.heartClicks + 1);
  try {
    await updateDoc(doc(db, 'spaces', uid), {
      heartClicks: nextClicks,
      updatedAt: serverTimestamp(),
    });
    return { ...current, heartClicks: nextClicks };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}`);
  }
}

export async function addFirestoreMemory(uid: string, input: Omit<MemoryEntry, 'id' | 'hearts'>): Promise<MemoryEntry> {
  const outcome = validateMemoryInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('mem');
  try {
    await setDoc(doc(db, 'spaces', uid, 'memories', id), {
      ownerId: uid,
      ...outcome.data,
      hearts: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data, hearts: 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/memories/${id}`);
  }
}

export async function heartFirestoreMemory(uid: string, memory: MemoryEntry): Promise<MemoryEntry> {
  const nextHearts = Math.min(100000, memory.hearts + 1);
  try {
    await updateDoc(doc(db, 'spaces', uid, 'memories', memory.id), {
      hearts: nextHearts,
      updatedAt: serverTimestamp(),
    });
    return { ...memory, hearts: nextHearts };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}/memories/${memory.id}`);
  }
}

export async function deleteFirestoreMemory(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'memories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/memories/${id}`);
  }
}

export async function addFirestorePhoto(uid: string, input: Omit<PhotoEntry, 'id'>): Promise<PhotoEntry> {
  const outcome = validatePhotoInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('photo');
  try {
    await setDoc(doc(db, 'spaces', uid, 'photos', id), {
      ownerId: uid,
      ...outcome.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/photos/${id}`);
  }
}

export async function deleteFirestorePhoto(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'photos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/photos/${id}`);
  }
}

export async function addFirestoreResolution(uid: string, input: Omit<ResolutionEntry, 'id'>): Promise<ResolutionEntry> {
  const outcome = validateResolutionInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('res');
  try {
    await setDoc(doc(db, 'spaces', uid, 'resolutions', id), {
      ownerId: uid,
      ...outcome.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/resolutions/${id}`);
  }
}

export async function toggleFirestoreResolution(uid: string, resolution: ResolutionEntry, completed: boolean): Promise<ResolutionEntry> {
  try {
    await updateDoc(doc(db, 'spaces', uid, 'resolutions', resolution.id), {
      completed,
      updatedAt: serverTimestamp(),
    });
    return { ...resolution, completed };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}/resolutions/${resolution.id}`);
  }
}

export async function deleteFirestoreResolution(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'resolutions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/resolutions/${id}`);
  }
}

export async function addFirestoreReason(uid: string, input: Omit<ReasonEntry, 'id' | 'hearts'>): Promise<ReasonEntry> {
  const outcome = validateReasonInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('reason');
  try {
    await setDoc(doc(db, 'spaces', uid, 'reasons', id), {
      ownerId: uid,
      ...outcome.data,
      hearts: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data, hearts: 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/reasons/${id}`);
  }
}

export async function heartFirestoreReason(uid: string, reason: ReasonEntry): Promise<ReasonEntry> {
  const nextHearts = Math.min(100000, reason.hearts + 1);
  try {
    await updateDoc(doc(db, 'spaces', uid, 'reasons', reason.id), {
      hearts: nextHearts,
      updatedAt: serverTimestamp(),
    });
    return { ...reason, hearts: nextHearts };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `spaces/${uid}/reasons/${reason.id}`);
  }
}

export async function deleteFirestoreReason(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'reasons', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/reasons/${id}`);
  }
}

export async function addFirestoreVoiceMemo(uid: string, input: Omit<VoiceMemoEntry, 'id'>): Promise<VoiceMemoEntry> {
  const outcome = validateVoiceMemoInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('voice');
  try {
    await setDoc(doc(db, 'spaces', uid, 'voiceMemos', id), {
      ownerId: uid,
      ...outcome.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/voiceMemos/${id}`);
  }
}

export async function deleteFirestoreVoiceMemo(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'voiceMemos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/voiceMemos/${id}`);
  }
}

export async function addFirestoreMapPin(uid: string, input: Omit<MapPinEntry, 'id'>): Promise<MapPinEntry> {
  const outcome = validateMapPinInput(input);
  if (!outcome.ok) throw new Error(outcome.error);
  const id = makeClientId('pin');
  try {
    await setDoc(doc(db, 'spaces', uid, 'mapPins', id), {
      ownerId: uid,
      ...outcome.data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id, ...outcome.data };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `spaces/${uid}/mapPins/${id}`);
  }
}

export async function deleteFirestoreMapPin(uid: string, id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'spaces', uid, 'mapPins', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `spaces/${uid}/mapPins/${id}`);
  }
}
