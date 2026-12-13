/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MalaPractice } from './components/MalaPractice';
import { MusicLibrary } from './components/MusicLibrary';
import { ProgressAnalytics } from './components/ProgressAnalytics';
import { SaveSessionModal } from './components/SaveSessionModal';
import { SessionJournal } from './components/SessionJournal';
import { TopBar } from './components/TopBar';
import { OfflineIndicator } from './components/PWAInstallButton';
import {
  AppSettings,
  AppTab,
  DraftSession,
  JapSession,
  MantraItem,
  TrackItem,
} from './types/sadhana';
import { audioEngine } from './utils/audioEngine';
import {
  BUILTIN_TRACKS,
  DEFAULT_DRAFT,
  computeProgressStats,
  deleteSavedSong,
  exportSadhanaBackup,
  getAllSavedSongs,
  incrementSongPlayCount,
  loadDraft,
  loadMantras,
  loadSessions,
  loadSettings,
  saveDraft,
  saveMantras,
  saveSessions,
  saveSettings,
  saveUploadedSong,
  toDateKey,
} from './utils/storage';

const CREATOR_INFO = Object.freeze({
  name: 'Kapil Bishwas',
  whatsapp: '9823191069',
});

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [mantras, setMantras] = useState<MantraItem[]>(() => loadMantras());
  const [sessions, setSessions] = useState<JapSession[]>(() => loadSessions());
  const [draft, setDraft] = useState<DraftSession>(() => loadDraft());
  const [savedSongs, setSavedSongs] = useState<TrackItem[]>([]);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Audio playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const allTracks = useMemo(() => [...savedSongs, ...BUILTIN_TRACKS], [savedSongs]);

  const currentTrack = useMemo(
    () => allTracks.find((t) => t.id === settings.selectedTrackId) || allTracks[0],
    [allTracks, settings.selectedTrackId]
  );

  const activeMantra = useMemo(
    () => mantras.find((m) => m.id === draft.mantraId) || mantras[0],
    [mantras, draft.mantraId]
  );

  const stats = useMemo(() => computeProgressStats(sessions), [sessions]);

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Load saved songs from IndexedDB on mount
  useEffect(() => {
    void getAllSavedSongs().then((songs) => {
      setSavedSongs(songs);
    });
  }, []);

  // Subscribe to audio engine updates
  useEffect(() => {
    audioEngine.setVolume(settings.volume);
    audioEngine.setLoop(settings.loopTrack);
    audioEngine.setTanpuraBed(settings.tanpuraBedEnabled, settings.tanpuraBedVolume);

    const unsub = audioEngine.subscribe((st) => {
      setIsPlaying(st.isPlaying);
      setCurrentTime(st.currentTime);
      setDuration(st.duration);
      setAudioError(st.error);
    });
    return unsub;
  }, [settings.volume, settings.loopTrack, settings.tanpuraBedEnabled, settings.tanpuraBedVolume]);

  // Persist local state
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveMantras(mantras);
  }, [mantras]);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveDraft(draft);
  }, [draft]);

  // Session timer: ticks while active session is underway OR music is playing
  useEffect(() => {
    const active = draft.startedAt !== null || isPlaying;
    if (!active) return;
    const timer = window.setInterval(() => {
      setDraft((prev) => ({
        ...prev,
        startedAt: prev.startedAt ?? Date.now(),
        elapsedSec: prev.elapsedSec + 1,
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [draft.startedAt, isPlaying]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleCountBead = useCallback(() => {
    setDraft((prev) => {
      const nextBead = prev.beadCount + 1;
      const completedMala = nextBead >= 108;
      audioEngine.playBeadSound(settings.beadSound, completedMala);

      if (settings.hapticsEnabled && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(completedMala ? [40, 40, 80] : 14);
        } catch {
          // ignore
        }
      }

      if (completedMala) {
        showToast('108 beads completed — 1 Mala!');
      }

      return {
        ...prev,
        startedAt: prev.startedAt ?? Date.now(),
        beadCount: completedMala ? 0 : nextBead,
        malasInSession: completedMala ? prev.malasInSession + 1 : prev.malasInSession,
        totalSessionJaps: prev.totalSessionJaps + 1,
      };
    });
  }, [settings.beadSound, settings.hapticsEnabled, showToast]);

  // Auto-Jap Pacer
  useEffect(() => {
    if (settings.autoJapIntervalSec <= 0) return;
    const ms = Math.round(settings.autoJapIntervalSec * 1000);
    const timer = window.setInterval(() => {
      handleCountBead();
    }, ms);
    return () => clearInterval(timer);
  }, [settings.autoJapIntervalSec, handleCountBead]);

  const handleResetSession = () => {
    setDraft((prev) => ({
      ...DEFAULT_DRAFT,
      mantraId: prev.mantraId,
    }));
    setSettings((prev) => ({ ...prev, autoJapIntervalSec: 0 }));
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleAddCustomMantra = (name: string, script: string) => {
    const newMantra: MantraItem = {
      id: `custom-${Date.now()}`,
      name,
      script: script || undefined,
      isCustom: true,
    };
    setMantras((prev) => [...prev, newMantra]);
    setDraft((prev) => ({ ...prev, mantraId: newMantra.id }));
    showToast(`Added "${name}" to your mantras.`);
  };

  const handleTogglePlay = async () => {
    if (!currentTrack) return;
    await audioEngine.togglePlay(currentTrack);
    if (!isPlaying && currentTrack.kind === 'uploaded') {
      void incrementSongPlayCount(currentTrack.id);
      setSavedSongs((prev) =>
        prev.map((s) => (s.id === currentTrack.id ? { ...s, playCount: s.playCount + 1 } : s))
      );
    }
  };

  const handleSelectTrack = async (trackId: string, autoplay = true) => {
    const target = allTracks.find((t) => t.id === trackId);
    if (!target) return;
    handleUpdateSettings({ selectedTrackId: trackId });
    if (autoplay || isPlaying) {
      await audioEngine.playTrack(target);
      if (target.kind === 'uploaded') {
        void incrementSongPlayCount(target.id);
        setSavedSongs((prev) =>
          prev.map((s) => (s.id === target.id ? { ...s, playCount: s.playCount + 1 } : s))
        );
      }
    }
  };

  const handleNextTrack = () => {
    const idx = allTracks.findIndex((t) => t.id === currentTrack.id);
    const next = allTracks[(idx + 1) % allTracks.length];
    if (next) void handleSelectTrack(next.id, true);
  };

  const handlePrevTrack = () => {
    const idx = allTracks.findIndex((t) => t.id === currentTrack.id);
    const prev = allTracks[(idx - 1 + allTracks.length) % allTracks.length];
    if (prev) void handleSelectTrack(prev.id, true);
  };

  // Advance automatically when loop is off
  useEffect(() => {
    audioEngine.setOnTrackEnded(() => {
      if (!settings.loopTrack) {
        const idx = allTracks.findIndex((t) => t.id === currentTrack.id);
        const next = allTracks[(idx + 1) % allTracks.length];
        if (next) void handleSelectTrack(next.id, true);
      }
    });
    return () => audioEngine.setOnTrackEnded(null);
  });

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: TrackItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(f.name)) {
        continue;
      }
      const saved = await saveUploadedSong(f);
      added.push(saved);
    }
    if (added.length > 0) {
      setSavedSongs((prev) => [...added, ...prev]);
      const first = added[0];
      handleUpdateSettings({ selectedTrackId: first.id });
      await audioEngine.playTrack(first);
      showToast(`Saved "${first.title}" and started playback.`);
    }
  };

  const handleDeleteSong = async (trackId: string) => {
    if (currentTrack.id === trackId) {
      audioEngine.stopAll();
      handleUpdateSettings({ selectedTrackId: BUILTIN_TRACKS[0].id });
    }
    await deleteSavedSong(trackId);
    setSavedSongs((prev) => prev.filter((s) => s.id !== trackId));
    showToast('Removed song from library.');
  };

  const handleConfirmSaveSession = (note: string, manualMinutes?: number) => {
    const durationSec = manualMinutes ? manualMinutes * 60 : Math.max(1, draft.elapsedSec);
    const newSession: JapSession = {
      id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      dateKey: toDateKey(new Date()),
      timestamp: Date.now(),
      mantraId: activeMantra.id,
      mantraName: activeMantra.name,
      japsCount: draft.totalSessionJaps,
      malasCount: draft.malasInSession,
      durationSec,
      trackTitle: currentTrack.title,
      note,
    };

    setSessions((prev) => [newSession, ...prev]);
    setDraft({
      ...DEFAULT_DRAFT,
      mantraId: draft.mantraId,
    });
    setSettings((prev) => ({ ...prev, autoJapIntervalSec: 0 }));
    setSaveModalOpen(false);
    showToast('Session saved to your daily progress.');
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    showToast('Session deleted.');
  };

  const handleExportBackup = () => {
    const json = exportSadhanaBackup(sessions, mantras, settings);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `japmala-sadhana-${toDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText);
      if (parsed && Array.isArray(parsed.sessions)) {
        setSessions(parsed.sessions);
        if (Array.isArray(parsed.mantras) && parsed.mantras.length > 0) {
          setMantras(parsed.mantras);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const hasUnsavedProgress = draft.totalSessionJaps > 0 || draft.elapsedSec >= 10;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-stone-900 dark:bg-[#111315] dark:text-stone-100 transition-colors">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSaveModal={() => setSaveModalOpen(true)}
        hasUnsavedProgress={hasUnsavedProgress}
      />

      <main>
        {activeTab === 'practice' && (
          <MalaPractice
            draft={draft}
            mantras={mantras}
            tracks={allTracks}
            currentTrack={currentTrack}
            settings={settings}
            stats={stats}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            audioError={audioError}
            onCountBead={handleCountBead}
            onResetSession={handleResetSession}
            onSelectMantra={(mantraId) => setDraft((prev) => ({ ...prev, mantraId }))}
            onAddCustomMantra={handleAddCustomMantra}
            onUpdateSettings={handleUpdateSettings}
            onTogglePlay={() => void handleTogglePlay()}
            onSelectTrack={(id) => void handleSelectTrack(id, true)}
            onNextTrack={handleNextTrack}
            onPrevTrack={handlePrevTrack}
            onSeek={(sec) => audioEngine.seek(sec)}
            onUploadFiles={handleUploadFiles}
            onOpenSaveModal={() => setSaveModalOpen(true)}
            onGoToProgress={() => setActiveTab('progress')}
            onGoToMusic={() => setActiveTab('music')}
          />
        )}

        {activeTab === 'music' && (
          <MusicLibrary
            tracks={allTracks}
            currentTrack={currentTrack}
            settings={settings}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            audioError={audioError}
            onSelectAndPlayTrack={(id) => {
              if (currentTrack.id === id) {
                void handleTogglePlay();
              } else {
                void handleSelectTrack(id, true);
              }
            }}
            onTogglePlay={() => void handleTogglePlay()}
            onSeek={(sec) => audioEngine.seek(sec)}
            onUpdateSettings={handleUpdateSettings}
            onUploadFiles={handleUploadFiles}
            onDeleteSong={handleDeleteSong}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressAnalytics
            stats={stats}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onGoToPractice={() => setActiveTab('practice')}
          />
        )}

        {activeTab === 'journal' && (
          <SessionJournal
            sessions={sessions}
            mantras={mantras}
            onDeleteSession={handleDeleteSession}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      <footer className="border-t border-stone-200/80 dark:border-stone-800/80 pb-24 md:pb-8 pt-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-stone-500 dark:text-stone-400">
          <span>
            Developer &amp; Creator: <strong className="font-medium text-stone-700 dark:text-stone-200">{CREATOR_INFO.name}</strong>
          </span>
          <span className="font-mono-num">
            WhatsApp: <strong className="font-medium text-stone-700 dark:text-stone-200">{CREATOR_INFO.whatsapp}</strong>
          </span>
        </div>
      </footer>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <SaveSessionModal
        isOpen={saveModalOpen}
        draft={draft}
        mantra={activeMantra}
        currentTrack={currentTrack}
        onClose={() => setSaveModalOpen(false)}
        onConfirmSave={handleConfirmSaveSession}
      />

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
