import {
  AppSettings,
  DailyAggregate,
  DraftSession,
  JapSession,
  MantraItem,
  ProgressStats,
  TrackItem,
} from '../types/sadhana';

const SESSIONS_KEY = 'japmala_sessions_v1';
const MANTRAS_KEY = 'japmala_mantras_v1';
const DRAFT_KEY = 'japmala_draft_v1';
const SETTINGS_KEY = 'japmala_settings_v1';

const DB_NAME = 'JapMalaAudioDB';
const DB_VERSION = 1;
const SONG_STORE = 'songs';

export const BUILTIN_TRACKS: TrackItem[] = [
  {
    id: 'builtin-tanpura',
    title: 'Sacred Tanpura Drone (C#)',
    subtitle: 'Traditional Sa-Pa-Sa meditative string resonance',
    kind: 'built-in',
    soundscapeId: 'tanpura',
    addedAt: 0,
    playCount: 0,
  },
  {
    id: 'builtin-om432',
    title: '432 Hz Om Nāda Resonance',
    subtitle: 'Deep harmonic bowl & breath swell drone',
    kind: 'built-in',
    soundscapeId: 'om_432',
    addedAt: 0,
    playCount: 0,
  },
  {
    id: 'builtin-bansuri',
    title: 'Dawn Bansuri & Temple Chimes',
    subtitle: 'Soft morning raga intervals with bronze bells',
    kind: 'built-in',
    soundscapeId: 'bansuri',
    addedAt: 0,
    playCount: 0,
  },
  {
    id: 'builtin-kirtan',
    title: 'Sankirtan Harmonium & Manjira',
    subtitle: 'Warm reed drone with gentle rhythmic brass chime',
    kind: 'built-in',
    soundscapeId: 'kirtan_harmonium',
    addedAt: 0,
    playCount: 0,
  },
];

export const DEFAULT_MANTRAS: MantraItem[] = [
  {
    id: 'radha',
    name: 'Radha Naam',
    script: 'राधा राधा',
    meaning: 'Devotional remembrance of Divine Grace',
  },
  {
    id: 'om-namah-shivaya',
    name: 'Om Namah Shivaya',
    script: 'ॐ नमः शिवाय',
    meaning: 'Panchakshari mantra of inner stillness',
  },
  {
    id: 'jai-shri-ram',
    name: 'Shri Ram Jai Ram',
    script: 'श्री राम जय राम',
    meaning: 'Tarak mantra of steady devotion & peace',
  },
  {
    id: 'hare-krishna',
    name: 'Hare Krishna Mahamantra',
    script: 'हरे कृष्ण हरे कृष्ण',
    meaning: 'Joyous sankirtan chant of awakening',
  },
  {
    id: 'waheguru',
    name: 'Waheguru Simran',
    script: 'ਵਾਹਿਗੁਰੂ',
    meaning: 'Wonder and gratitude in the Eternal Light',
  },
  {
    id: 'om',
    name: 'Om (Pranava)',
    script: 'ॐ',
    meaning: 'Primordial sound of pure awareness',
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  dailyGoalJaps: 108,
  beadSound: 'wood',
  hapticsEnabled: true,
  autoJapIntervalSec: 0,
  theme: 'light',
  selectedTrackId: 'builtin-tanpura',
  volume: 0.72,
  loopTrack: true,
  tanpuraBedEnabled: false,
  tanpuraBedVolume: 0.35,
};

export const DEFAULT_DRAFT: DraftSession = {
  mantraId: 'radha',
  beadCount: 0,
  malasInSession: 0,
  totalSessionJaps: 0,
  elapsedSec: 0,
  startedAt: null,
};

export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToKey(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return toDateKey(dt);
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatReadableDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) {
    return `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return `${mins}m ${s % 60}s`;
  }
  return `${s}s`;
}

// LocalStorage persistence
export function loadSessions(): JapSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: JapSession[]): void {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // ignore storage quota edge cases
  }
}

export function loadMantras(): MantraItem[] {
  try {
    const raw = localStorage.getItem(MANTRAS_KEY);
    if (!raw) return DEFAULT_MANTRAS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_MANTRAS;
  } catch {
    return DEFAULT_MANTRAS;
  }
}

export function saveMantras(mantras: MantraItem[]): void {
  try {
    localStorage.setItem(MANTRAS_KEY, JSON.stringify(mantras));
  } catch {
    // ignore
  }
}

export function loadDraft(): DraftSession {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return DEFAULT_DRAFT;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_DRAFT, ...parsed };
  } catch {
    return DEFAULT_DRAFT;
  }
}

export function saveDraft(draft: DraftSession): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

// Streak & Personal Best Calculation
export function computeProgressStats(sessions: JapSession[]): ProgressStats {
  const dailyMap: Record<string, DailyAggregate> = {};
  let totalLifetimeJaps = 0;
  let totalLifetimeMalas = 0;
  let totalLifetimeDurationSec = 0;
  let longestSessionSec = 0;

  for (const s of sessions) {
    totalLifetimeJaps += s.japsCount;
    totalLifetimeMalas += s.malasCount;
    totalLifetimeDurationSec += s.durationSec;
    if (s.durationSec > longestSessionSec) {
      longestSessionSec = s.durationSec;
    }

    if (!dailyMap[s.dateKey]) {
      dailyMap[s.dateKey] = {
        dateKey: s.dateKey,
        japs: 0,
        malas: 0,
        durationSec: 0,
        sessions: 0,
      };
    }
    dailyMap[s.dateKey].japs += s.japsCount;
    dailyMap[s.dateKey].malas += s.malasCount;
    dailyMap[s.dateKey].durationSec += s.durationSec;
    dailyMap[s.dateKey].sessions += 1;
  }

  const todayKey = toDateKey(new Date());
  const yesterdayKey = addDaysToKey(todayKey, -1);
  const todayAgg = dailyMap[todayKey];

  const todayJaps = todayAgg?.japs ?? 0;
  const todayMalas = todayAgg?.malas ?? 0;
  const todayDurationSec = todayAgg?.durationSec ?? 0;
  const practicedToday = Boolean(todayAgg && (todayAgg.japs > 0 || todayAgg.durationSec > 0));

  // Active days sorted ascending
  const activeDays = Object.keys(dailyMap)
    .filter((k) => dailyMap[k].japs > 0 || dailyMap[k].durationSec > 0)
    .sort();

  // Best Day
  let bestDayJaps = 0;
  let bestDayMalas = 0;
  let bestDayDate: string | null = null;
  for (const k of activeDays) {
    const agg = dailyMap[k];
    if (agg.japs > bestDayJaps) {
      bestDayJaps = agg.japs;
      bestDayMalas = agg.malas;
      bestDayDate = k;
    }
  }

  // Best Streak across all time
  let bestStreak = 0;
  let runningStreak = 0;
  let prevKey: string | null = null;
  for (const k of activeDays) {
    if (prevKey && addDaysToKey(prevKey, 1) === k) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }
    if (runningStreak > bestStreak) {
      bestStreak = runningStreak;
    }
    prevKey = k;
  }

  // Current Streak (valid if practiced today OR yesterday)
  let currentStreak = 0;
  const anchorKey = practicedToday
    ? todayKey
    : dailyMap[yesterdayKey] && (dailyMap[yesterdayKey].japs > 0 || dailyMap[yesterdayKey].durationSec > 0)
      ? yesterdayKey
      : null;

  if (anchorKey) {
    let cursor = anchorKey;
    while (dailyMap[cursor] && (dailyMap[cursor].japs > 0 || dailyMap[cursor].durationSec > 0)) {
      currentStreak += 1;
      cursor = addDaysToKey(cursor, -1);
    }
  }

  return {
    todayJaps,
    todayMalas,
    todayDurationSec,
    practicedToday,
    currentStreak,
    bestStreak,
    bestDayJaps,
    bestDayMalas,
    bestDayDate,
    longestSessionSec,
    totalLifetimeJaps,
    totalLifetimeMalas,
    totalLifetimeDurationSec,
    totalSessions: sessions.length,
    dailyMap,
  };
}

// IndexedDB for Saved User Songs
interface StoredSongRecord {
  id: string;
  title: string;
  subtitle: string;
  fileSize: number;
  mimeType: string;
  durationSec?: number;
  addedAt: number;
  playCount: number;
  blob: Blob;
}

function openAudioDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SONG_STORE)) {
        db.createObjectStore(SONG_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function probeAudioDuration(blob: Blob): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const timer = window.setTimeout(() => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    }, 3000);

    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : undefined;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    audio.src = url;
  });
}

export async function getAllSavedSongs(): Promise<TrackItem[]> {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SONG_STORE, 'readonly');
      const store = tx.objectStore(SONG_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredSongRecord[]) || [];
        const items: TrackItem[] = records
          .sort((a, b) => b.addedAt - a.addedAt)
          .map((r) => ({
            id: r.id,
            title: r.title,
            subtitle: r.subtitle,
            kind: 'uploaded',
            durationSec: r.durationSec,
            fileSize: r.fileSize,
            mimeType: r.mimeType,
            addedAt: r.addedAt,
            playCount: r.playCount || 0,
          }));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveUploadedSong(file: File): Promise<TrackItem> {
  const durationSec = await probeAudioDuration(file);
  const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Saved Bhajan';
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  const record: StoredSongRecord = {
    id: `song-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: cleanTitle,
    subtitle: `Saved song · ${sizeMb} MB`,
    fileSize: file.size,
    mimeType: file.type || 'audio/mpeg',
    durationSec,
    addedAt: Date.now(),
    playCount: 0,
    blob: file,
  };

  const db = await openAudioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SONG_STORE, 'readwrite');
    tx.objectStore(SONG_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });

  return {
    id: record.id,
    title: record.title,
    subtitle: record.subtitle,
    kind: 'uploaded',
    durationSec: record.durationSec,
    fileSize: record.fileSize,
    mimeType: record.mimeType,
    addedAt: record.addedAt,
    playCount: 0,
  };
}

export async function getSavedSongBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SONG_STORE, 'readonly');
      const req = tx.objectStore(SONG_STORE).get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredSongRecord | undefined;
        resolve(rec ? rec.blob : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteSavedSong(id: string): Promise<void> {
  const db = await openAudioDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SONG_STORE, 'readwrite');
    tx.objectStore(SONG_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function incrementSongPlayCount(id: string): Promise<void> {
  try {
    const db = await openAudioDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SONG_STORE, 'readwrite');
      const store = tx.objectStore(SONG_STORE);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const rec = getReq.result as StoredSongRecord | undefined;
        if (rec) {
          rec.playCount = (rec.playCount || 0) + 1;
          store.put(rec);
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export function exportSadhanaBackup(sessions: JapSession[], mantras: MantraItem[], settings: AppSettings): string {
  return JSON.stringify(
    {
      app: 'JapMala',
      version: 1,
      exportedAt: new Date().toISOString(),
      sessions,
      mantras,
      settings,
    },
    null,
    2
  );
}
