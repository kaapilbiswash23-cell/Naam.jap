export type AppTab = 'practice' | 'music' | 'progress' | 'journal';

export type BeadSoundMode = 'wood' | 'bell' | 'silent';

export type SoundscapeId = 'tanpura' | 'om_432' | 'bansuri' | 'kirtan_harmonium';

export interface TrackItem {
  id: string;
  title: string;
  subtitle: string;
  kind: 'built-in' | 'uploaded';
  soundscapeId?: SoundscapeId;
  durationSec?: number;
  fileSize?: number;
  mimeType?: string;
  addedAt: number;
  playCount: number;
}

export interface MantraItem {
  id: string;
  name: string;
  script?: string;
  meaning?: string;
  isCustom?: boolean;
}

export interface JapSession {
  id: string;
  dateKey: string; // YYYY-MM-DD in local time
  timestamp: number;
  mantraId: string;
  mantraName: string;
  japsCount: number;
  malasCount: number;
  durationSec: number;
  trackTitle: string;
  note: string;
}

export interface DraftSession {
  mantraId: string;
  beadCount: number; // 0..107
  malasInSession: number;
  totalSessionJaps: number;
  elapsedSec: number;
  startedAt: number | null;
}

export interface AppSettings {
  dailyGoalJaps: number;
  beadSound: BeadSoundMode;
  hapticsEnabled: boolean;
  autoJapIntervalSec: number; // 0 = off, else 1.5, 2, 3
  theme: 'light' | 'dark';
  selectedTrackId: string;
  volume: number; // 0..1
  loopTrack: boolean;
  tanpuraBedEnabled: boolean;
  tanpuraBedVolume: number; // 0..1
}

export interface DailyAggregate {
  dateKey: string;
  japs: number;
  malas: number;
  durationSec: number;
  sessions: number;
}

export interface ProgressStats {
  todayJaps: number;
  todayMalas: number;
  todayDurationSec: number;
  practicedToday: boolean;
  currentStreak: number;
  bestStreak: number;
  bestDayJaps: number;
  bestDayMalas: number;
  bestDayDate: string | null;
  longestSessionSec: number;
  totalLifetimeJaps: number;
  totalLifetimeMalas: number;
  totalLifetimeDurationSec: number;
  totalSessions: number;
  dailyMap: Record<string, DailyAggregate>;
}
