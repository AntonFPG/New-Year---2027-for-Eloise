import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { BloomIntro } from './components/BloomIntro';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PhoneLockScreen } from './components/PhoneLockScreen';
import { PhoneShell } from './components/PhoneShell';
import { createSeedBundle } from './data/seedData';
import { auth, googleProvider } from './firebase';
import {
  addFirestoreMapPin,
  addFirestoreMemory,
  addFirestorePhoto,
  addFirestoreReason,
  addFirestoreResolution,
  addFirestoreVoiceMemo,
  addServerMapPin,
  addServerMemory,
  addServerPhoto,
  addServerReason,
  addServerResolution,
  addServerVoiceMemo,
  deleteFirestoreMapPin,
  deleteFirestoreMemory,
  deleteFirestorePhoto,
  deleteFirestoreReason,
  deleteFirestoreResolution,
  deleteFirestoreVoiceMemo,
  deleteServerMapPin,
  deleteServerMemory,
  deleteServerPhoto,
  deleteServerReason,
  deleteServerResolution,
  deleteServerVoiceMemo,
  heartFirestoreMemory,
  heartFirestoreReason,
  heartServerMemory,
  heartServerReason,
  incrementFirestoreHeartClicks,
  incrementServerHeartClicks,
  loadFirestoreBundle,
  loadServerBundle,
  toggleFirestoreResolution,
  toggleServerResolution,
  updateFirestoreAnniversary,
  updateFirestoreLetter,
  updateFirestoreSong,
  updateServerSpace,
} from './services/keepsakeService';
import type {
  AppStage,
  KeepsakeBundle,
  KeepsakeSpace,
  MapPinEntry,
  MemoryEntry,
  PhotoEntry,
  ReasonEntry,
  ResolutionEntry,
  VoiceMemoEntry,
} from './types';
import { isSfxMuted, playSoftTap, setSfxMuted, unlockAudioContext } from './utils/soundEffects';

function resolveInitialStage(): AppStage {
  if (typeof window === 'undefined') return 'bloom';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'phone';
  const stageParam = params.get('stage');
  if (stageParam === 'lock' || stageParam === 'phone' || stageParam === 'bloom') {
    return stageParam;
  }
  return 'bloom';
}

function KeepsakeApp() {
  const [stage, setStage] = useState<AppStage>(resolveInitialStage);
  const [bundle, setBundle] = useState<KeepsakeBundle>(() => createSeedBundle());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [sfxMuted, setSfxMutedState] = useState<boolean>(() => isSfxMuted());

  const handleToggleSfxMute = useCallback(() => {
    setSfxMutedState((prev) => {
      const next = !prev;
      setSfxMuted(next);
      if (!next) {
        unlockAudioContext();
        playSoftTap();
      }
      return next;
    });
  }, []);

  // Watch Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load persisted data from Firestore (when signed in) or Express full-stack API
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;

    const hydrate = async () => {
      try {
        if (user) {
          const cloudBundle = await loadFirestoreBundle(user.uid, bundle);
          if (!cancelled) setBundle(cloudBundle);
        } else {
          const serverBundle = await loadServerBundle();
          if (!cancelled) setBundle(serverBundle);
        }
      } catch (err) {
        console.error('Failed to hydrate keepsake data:', err);
      }
    };

    void hydrate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSaveLetter = useCallback(
    async (
      patch: Pick<
        KeepsakeSpace,
        'letterTitle' | 'letterBody' | 'letterSignOff' | 'recipientName' | 'senderName'
      >
    ) => {
      const updated = user
        ? await updateFirestoreLetter(user.uid, bundle.space, patch)
        : await updateServerSpace(patch);
      setBundle((prev) => ({ ...prev, space: updated }));
    },
    [user, bundle.space]
  );

  const handleSaveAnniversary = useCallback(
    async (patch: Pick<KeepsakeSpace, 'anniversaryDate' | 'weddingYear' | 'anniversaryNote'>) => {
      const updated = user
        ? await updateFirestoreAnniversary(user.uid, bundle.space, patch)
        : await updateServerSpace(patch);
      setBundle((prev) => ({ ...prev, space: updated }));
    },
    [user, bundle.space]
  );

  const handleSaveSong = useCallback(
    async (
      patch: Pick<
        KeepsakeSpace,
        'songTitle' | 'songArtist' | 'songNote' | 'songAudioUrl' | 'songTiktokId' | 'songYoutubeId'
      >
    ) => {
      const updated = user
        ? await updateFirestoreSong(user.uid, bundle.space, patch)
        : await updateServerSpace(patch);
      setBundle((prev) => ({ ...prev, space: updated }));
    },
    [user, bundle.space]
  );

  const handleHeartClick = useCallback(async () => {
    setBundle((prev) => ({
      ...prev,
      space: { ...prev.space, heartClicks: prev.space.heartClicks + 1 },
    }));
    try {
      const updated = user
        ? await incrementFirestoreHeartClicks(user.uid, bundle.space)
        : await incrementServerHeartClicks();
      setBundle((prev) => ({ ...prev, space: updated }));
    } catch (err) {
      console.error('Failed to persist heart click:', err);
    }
  }, [user, bundle.space]);

  const handleAddMemory = useCallback(
    async (input: Omit<MemoryEntry, 'id' | 'hearts'>) => {
      const created = user
        ? await addFirestoreMemory(user.uid, input)
        : await addServerMemory(input);
      setBundle((prev) => ({ ...prev, memories: [created, ...prev.memories] }));
    },
    [user]
  );

  const handleHeartMemory = useCallback(
    async (memory: MemoryEntry) => {
      setBundle((prev) => ({
        ...prev,
        memories: prev.memories.map((m) =>
          m.id === memory.id ? { ...m, hearts: m.hearts + 1 } : m
        ),
      }));
      const updated = user
        ? await heartFirestoreMemory(user.uid, memory)
        : await heartServerMemory(memory.id);
      setBundle((prev) => ({
        ...prev,
        memories: prev.memories.map((m) => (m.id === updated.id ? updated : m)),
      }));
    },
    [user]
  );

  const handleDeleteMemory = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestoreMemory(user.uid, id);
      } else {
        await deleteServerMemory(id);
      }
      setBundle((prev) => ({
        ...prev,
        memories: prev.memories.filter((m) => m.id !== id),
      }));
    },
    [user]
  );

  const handleAddPhoto = useCallback(
    async (input: Omit<PhotoEntry, 'id'>) => {
      const created = user
        ? await addFirestorePhoto(user.uid, input)
        : await addServerPhoto(input);
      setBundle((prev) => ({ ...prev, photos: [...prev.photos, created] }));
    },
    [user]
  );

  const handleDeletePhoto = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestorePhoto(user.uid, id);
      } else {
        await deleteServerPhoto(id);
      }
      setBundle((prev) => ({
        ...prev,
        photos: prev.photos.filter((p) => p.id !== id),
      }));
    },
    [user]
  );

  const handleAddResolution = useCallback(
    async (input: Omit<ResolutionEntry, 'id'>) => {
      const created = user
        ? await addFirestoreResolution(user.uid, input)
        : await addServerResolution(input);
      setBundle((prev) => ({ ...prev, resolutions: [created, ...prev.resolutions] }));
    },
    [user]
  );

  const handleToggleResolution = useCallback(
    async (item: ResolutionEntry, completed: boolean) => {
      setBundle((prev) => ({
        ...prev,
        resolutions: prev.resolutions.map((r) =>
          r.id === item.id ? { ...r, completed } : r
        ),
      }));
      const updated = user
        ? await toggleFirestoreResolution(user.uid, item, completed)
        : await toggleServerResolution(item.id, completed);
      setBundle((prev) => ({
        ...prev,
        resolutions: prev.resolutions.map((r) => (r.id === updated.id ? updated : r)),
      }));
    },
    [user]
  );

  const handleDeleteResolution = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestoreResolution(user.uid, id);
      } else {
        await deleteServerResolution(id);
      }
      setBundle((prev) => ({
        ...prev,
        resolutions: prev.resolutions.filter((r) => r.id !== id),
      }));
    },
    [user]
  );

  const handleAddReason = useCallback(
    async (input: Omit<ReasonEntry, 'id' | 'hearts'>) => {
      const created = user
        ? await addFirestoreReason(user.uid, input)
        : await addServerReason(input);
      setBundle((prev) => ({ ...prev, reasons: [created, ...prev.reasons] }));
    },
    [user]
  );

  const handleHeartReason = useCallback(
    async (reason: ReasonEntry) => {
      setBundle((prev) => ({
        ...prev,
        reasons: prev.reasons.map((r) =>
          r.id === reason.id ? { ...r, hearts: r.hearts + 1 } : r
        ),
      }));
      const updated = user
        ? await heartFirestoreReason(user.uid, reason)
        : await heartServerReason(reason.id);
      setBundle((prev) => ({
        ...prev,
        reasons: prev.reasons.map((r) => (r.id === updated.id ? updated : r)),
      }));
    },
    [user]
  );

  const handleDeleteReason = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestoreReason(user.uid, id);
      } else {
        await deleteServerReason(id);
      }
      setBundle((prev) => ({
        ...prev,
        reasons: prev.reasons.filter((r) => r.id !== id),
      }));
    },
    [user]
  );

  const handleAddVoiceMemo = useCallback(
    async (input: Omit<VoiceMemoEntry, 'id'>) => {
      const created = user
        ? await addFirestoreVoiceMemo(user.uid, input)
        : await addServerVoiceMemo(input);
      setBundle((prev) => ({ ...prev, voiceMemos: [created, ...prev.voiceMemos] }));
    },
    [user]
  );

  const handleDeleteVoiceMemo = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestoreVoiceMemo(user.uid, id);
      } else {
        await deleteServerVoiceMemo(id);
      }
      setBundle((prev) => ({
        ...prev,
        voiceMemos: prev.voiceMemos.filter((v) => v.id !== id),
      }));
    },
    [user]
  );

  const handleAddMapPin = useCallback(
    async (input: Omit<MapPinEntry, 'id'>) => {
      const created = user
        ? await addFirestoreMapPin(user.uid, input)
        : await addServerMapPin(input);
      setBundle((prev) => ({ ...prev, mapPins: [created, ...prev.mapPins] }));
    },
    [user]
  );

  const handleDeleteMapPin = useCallback(
    async (id: string) => {
      if (user) {
        await deleteFirestoreMapPin(user.uid, id);
      } else {
        await deleteServerMapPin(id);
      }
      setBundle((prev) => ({
        ...prev,
        mapPins: prev.mapPins.filter((p) => p.id !== id),
      }));
    },
    [user]
  );

  if (stage === 'bloom') {
    return (
      <BloomIntro
        recipientName={bundle.space.recipientName}
        senderName={bundle.space.senderName}
        sfxMuted={sfxMuted}
        onToggleSfxMute={handleToggleSfxMute}
        onContinue={() => setStage('lock')}
      />
    );
  }

  if (stage === 'lock') {
    return (
      <PhoneLockScreen
        recipientName={bundle.space.recipientName}
        senderName={bundle.space.senderName}
        sfxMuted={sfxMuted}
        onToggleSfxMute={handleToggleSfxMute}
        onUnlock={() => setStage('phone')}
        onReplayBloom={() => setStage('bloom')}
      />
    );
  }

  return (
    <PhoneShell
      bundle={bundle}
      user={user}
      authBusy={authBusy}
      sfxMuted={sfxMuted}
      onToggleSfxMute={handleToggleSfxMute}
      onSaveLetter={handleSaveLetter}
      onSaveAnniversary={handleSaveAnniversary}
      onSaveSong={handleSaveSong}
      onHeartClick={handleHeartClick}
      onAddMemory={handleAddMemory}
      onHeartMemory={handleHeartMemory}
      onDeleteMemory={handleDeleteMemory}
      onAddPhoto={handleAddPhoto}
      onDeletePhoto={handleDeletePhoto}
      onAddResolution={handleAddResolution}
      onToggleResolution={handleToggleResolution}
      onDeleteResolution={handleDeleteResolution}
      onAddReason={handleAddReason}
      onHeartReason={handleHeartReason}
      onDeleteReason={handleDeleteReason}
      onAddVoiceMemo={handleAddVoiceMemo}
      onDeleteVoiceMemo={handleDeleteVoiceMemo}
      onAddMapPin={handleAddMapPin}
      onDeleteMapPin={handleDeleteMapPin}
      onSignInGoogle={handleSignInGoogle}
      onSignOut={handleSignOut}
      onReplayBloom={() => setStage('bloom')}
      onLockPhone={() => setStage('lock')}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KeepsakeApp />
    </ErrorBoundary>
  );
}
