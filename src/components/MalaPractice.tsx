import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Moon,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sun,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AppSettings,
  BeadSoundMode,
  DraftSession,
  MantraItem,
  ProgressStats,
  TrackItem,
} from '../types/sadhana';
import { formatDuration } from '../utils/storage';
import { audioEngine } from '../utils/audioEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface MalaPracticeProps {
  draft: DraftSession;
  mantras: MantraItem[];
  tracks: TrackItem[];
  currentTrack: TrackItem;
  settings: AppSettings;
  stats: ProgressStats;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  onCountBead: () => void;
  onResetSession: () => void;
  onSelectMantra: (mantraId: string) => void;
  onAddCustomMantra: (name: string, script: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTogglePlay: () => void;
  onSelectTrack: (trackId: string) => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
  onSeek: (sec: number) => void;
  onUploadFiles: (files: FileList | null) => Promise<void>;
  onOpenSaveModal: () => void;
  onGoToProgress: () => void;
  onGoToMusic: () => void;
}

const TOTAL_BEADS = 108;
const COVER_IMAGE_URL = `${import.meta.env.BASE_URL}src/assets/images/meditation_sanctuary_cover_1796574314888.jpg`;

export const MalaPractice: React.FC<MalaPracticeProps> = ({
  draft,
  mantras,
  tracks,
  currentTrack,
  settings,
  stats,
  isPlaying,
  currentTime,
  duration,
  audioError,
  onCountBead,
  onResetSession,
  onSelectMantra,
  onAddCustomMantra,
  onUpdateSettings,
  onTogglePlay,
  onSelectTrack,
  onNextTrack,
  onPrevTrack,
  onSeek,
  onUploadFiles,
  onOpenSaveModal,
  onGoToProgress,
  onGoToMusic,
}) => {
  const [pulseScale, setPulseScale] = useState(false);
  const [showCustomMantra, setShowCustomMantra] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customScript, setCustomScript] = useState('');
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 24 }, () => 0.1));
  const [imgFailed, setImgFailed] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeMantra = useMemo(
    () => mantras.find((m) => m.id === draft.mantraId) || mantras[0],
    [mantras, draft.mantraId]
  );

  // Precompute 108 bead coordinates on a 320x320 SVG ring
  const beads = useMemo(() => {
    const cx = 160;
    const cy = 160;
    const radius = 136;
    return Array.from({ length: TOTAL_BEADS }, (_, index) => {
      const angle = ((index / TOTAL_BEADS) * 2 * Math.PI) - Math.PI / 2;
      return {
        index,
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
  }, []);

  // Waveform animation when audio is playing
  useEffect(() => {
    if (!isPlaying) {
      setBars(Array.from({ length: 24 }, () => 0.1));
      return;
    }
    let rafId = 0;
    let lastUpdate = 0;
    const loop = (ts: number) => {
      if (ts - lastUpdate > 70) {
        setBars(audioEngine.getVisualizerBars(24));
        lastUpdate = ts;
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Keyboard spacebar shortcut for counting Jap
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        triggerJap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const triggerJap = () => {
    setPulseScale(true);
    window.setTimeout(() => setPulseScale(false), 140);
    onCountBead();
  };

  const handleCreateCustomMantra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddCustomMantra(customName.trim(), customScript.trim());
    setCustomName('');
    setCustomScript('');
    setShowCustomMantra(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setIsUploading(true);
    try {
      await onUploadFiles(e.target.files);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const goalPct = Math.min(100, Math.round((stats.todayJaps / Math.max(1, settings.dailyGoalJaps)) * 100));

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
      {/* Workspace Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
            Naam Jap &amp; Sacred Sound
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Tap the mala or press Space to count · Pair with your saved bhajan or sacred drone
          </p>
        </div>

        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
            }
            aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[40px] min-w-[40px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{settings.theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Balanced Sanctuary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6 items-stretch">
        {/* Left Column: 108-Bead Mala & Jap Counter (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5 sm:p-8 flex flex-col justify-between">
          {/* Mantra & Tactile Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <label htmlFor="mantra-select" className="sr-only">
                Select Mantra
              </label>
              <select
                id="mantra-select"
                value={draft.mantraId}
                onChange={(e) => onSelectMantra(e.target.value)}
                className="min-h-[42px] w-full sm:w-auto max-w-xs px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 text-sm font-medium text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
              >
                {mantras.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.script ? `(${m.script})` : ''}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowCustomMantra((v) => !v)}
                aria-label="Add custom mantra"
                className="min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Custom</span>
              </button>
            </div>

            {/* Bead Sound Segmented Switch */}
            <div
              role="group"
              aria-label="Bead feedback sound"
              className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800"
            >
              {(['wood', 'bell', 'silent'] as BeadSoundMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ beadSound: mode })}
                  className={`min-h-[34px] px-2.5 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 ${
                    settings.beadSound === mode
                      ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Inline Custom Mantra Creator */}
          {showCustomMantra && (
            <form
              onSubmit={handleCreateCustomMantra}
              className="mt-4 p-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900/70 flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Mantra or Naam (e.g. Om Namo Narayanaya)"
                className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
                required
              />
              <input
                type="text"
                value={customScript}
                onChange={(e) => setCustomScript(e.target.value)}
                placeholder="Script (optional)"
                className="sm:w-36 min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-950 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-600 text-white text-xs font-medium hover:bg-amber-700 transition-colors whitespace-nowrap"
                >
                  Add Naam
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomMantra(false)}
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Central 108-Bead Interactive Mala */}
          <div className="my-6 flex flex-col items-center justify-center">
            <div className="relative w-[300px] h-[300px] sm:w-[340px] sm:h-[340px] flex items-center justify-center select-none">
              <svg
                viewBox="0 0 320 320"
                className="w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {/* Delicate mala thread circle */}
                <circle
                  cx="160"
                  cy="160"
                  r="136"
                  fill="none"
                  className="stroke-stone-200 dark:stroke-stone-800"
                  strokeWidth="1.5"
                />
                {/* 108 Beads */}
                {beads.map((b) => {
                  const isDone = b.index < draft.beadCount;
                  const isCurrent = b.index === draft.beadCount;
                  return (
                    <circle
                      key={b.index}
                      cx={b.x}
                      cy={b.y}
                      r={isCurrent ? 4.2 : isDone ? 3.2 : 2.3}
                      className={
                        isCurrent
                          ? 'fill-amber-600 dark:fill-amber-400 transition-all duration-150'
                          : isDone
                            ? 'fill-amber-500/85 dark:fill-amber-500/80 transition-all duration-150'
                            : 'fill-stone-300 dark:fill-stone-700'
                      }
                    />
                  );
                })}
                {/* Meru (Crown) Bead Marker at 12 o'clock */}
                <circle
                  cx="160"
                  cy="14"
                  r="5.5"
                  className="fill-amber-700 dark:fill-amber-400"
                />
              </svg>

              {/* Central Tactile Tap Circle */}
              <button
                type="button"
                onClick={triggerJap}
                aria-label={`Count one ${activeMantra.name} jap. Current bead ${draft.beadCount} of 108.`}
                className={`absolute w-[204px] h-[204px] sm:w-[228px] sm:h-[228px] rounded-full border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 hover:border-amber-500/60 dark:hover:border-amber-500/60 shadow-sm flex flex-col items-center justify-center px-4 text-center cursor-pointer transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
                  pulseScale ? 'scale-[0.96]' : 'scale-100'
                }`}
              >
                {activeMantra.script && (
                  <span className="font-display text-2xl sm:text-3xl font-semibold text-amber-700 dark:text-amber-400 leading-tight">
                    {activeMantra.script}
                  </span>
                )}
                <span className="text-xs font-medium text-stone-600 dark:text-stone-400 mt-1 truncate max-w-[180px]">
                  {activeMantra.name}
                </span>

                <div className="mt-3 flex items-baseline gap-1 font-mono-num">
                  <span className="text-4xl sm:text-5xl font-semibold text-stone-900 dark:text-stone-50">
                    {draft.beadCount}
                  </span>
                  <span className="text-sm text-stone-500 dark:text-stone-400">/ 108</span>
                </div>

                <span className="mt-2 text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  Tap to chant
                </span>
              </button>
            </div>
          </div>

          {/* Session Metrics & Auto-Jap / Save Row */}
          <div className="pt-5 border-t border-stone-200 dark:border-stone-800 space-y-5">
            <div className="grid grid-cols-3 gap-4 text-center sm:text-left">
              <div>
                <div className="text-xs text-stone-500 dark:text-stone-400">Session Japs</div>
                <div className="font-mono-num text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
                  {draft.totalSessionJaps}
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500 dark:text-stone-400">Completed Malas</div>
                <div className="font-mono-num text-xl sm:text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                  {draft.malasInSession}
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-500 dark:text-stone-400">Duration</div>
                <div className="font-mono-num text-xl sm:text-2xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
                  {formatDuration(draft.elapsedSec)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Auto-Jap Pacer */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-600 dark:text-stone-400 whitespace-nowrap">
                  Auto-pacer:
                </span>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-100 dark:bg-stone-900 border border-stone-200/60 dark:border-stone-800">
                  {[
                    { label: 'Off', val: 0 },
                    { label: '1.5s', val: 1.5 },
                    { label: '2s', val: 2 },
                    { label: '3s', val: 3 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => onUpdateSettings({ autoJapIntervalSec: opt.val })}
                      className={`min-h-[32px] px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        settings.autoJapIntervalSec === opt.val
                          ? 'bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-xs'
                          : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reset & Save Actions */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResetSession}
                  disabled={draft.totalSessionJaps === 0 && draft.elapsedSec === 0}
                  className="min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-40 disabled:pointer-events-none transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenSaveModal}
                  className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                >
                  Save Jap Session
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sacred Music Player + Daily Streak Card (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* Music & Saved Song Player */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5 sm:p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
                  Sacred Music Player
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Play your saved song or built-in meditative drones
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToMusic}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-2"
              >
                Library ({tracks.length})
              </button>
            </div>

            {/* Now Playing Header with Cover Art */}
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-stone-200 dark:border-stone-800 bg-stone-900 flex items-center justify-center">
                {!imgFailed ? (
                  <img
                    src={COVER_IMAGE_URL}
                    alt="Sacred brass singing bowl and wooden mala"
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-display text-2xl text-amber-400">ॐ</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                  {currentTrack.title}
                </div>
                <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                  {currentTrack.kind === 'uploaded' ? 'Saved Song' : 'Built-in Soundscape'} ·{' '}
                  {currentTrack.subtitle}
                </div>
              </div>
            </div>

            {/* Live Waveform Bars */}
            <div
              aria-hidden="true"
              className="h-10 flex items-end justify-between gap-1 px-1"
            >
              {bars.map((val, i) => (
                <div
                  key={i}
                  style={{ height: `${Math.round(val * 100)}%` }}
                  className={`flex-1 rounded-sm transition-all duration-100 ${
                    isPlaying
                      ? 'bg-amber-600/80 dark:bg-amber-400/80'
                      : 'bg-stone-200 dark:bg-stone-800'
                  }`}
                />
              ))}
            </div>

            {/* Seek Bar for Uploaded Songs */}
            {currentTrack.kind === 'uploaded' ? (
              <div className="space-y-1.5">
                <input
                  type="range"
                  aria-label="Seek song position"
                  min={0}
                  max={duration > 0 ? duration : 100}
                  value={Math.min(currentTime, duration || 100)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="w-full accent-amber-600 cursor-pointer h-1.5"
                />
                <div className="flex justify-between text-[11px] font-mono-num text-stone-500 dark:text-stone-400">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{duration > 0 ? formatDuration(duration) : '--:--'}</span>
                </div>
              </div>
            ) : (
              <div className="flex justify-between text-[11px] font-mono-num text-stone-500 dark:text-stone-400">
                <span>Continuous live resonance</span>
                <span>{formatDuration(currentTime)}</span>
              </div>
            )}

            {audioError && (
              <p className="text-xs text-red-600 dark:text-red-400">{audioError}</p>
            )}

            {/* Playback Controls */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ loopTrack: !settings.loopTrack })}
                aria-label={settings.loopTrack ? 'Disable loop' : 'Enable loop'}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border transition-colors ${
                  settings.loopTrack
                    ? 'border-amber-600/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                    : 'border-stone-200 dark:border-stone-800 text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevTrack}
                  aria-label="Previous track"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause music' : 'Play music'}
                  className="min-h-[48px] px-6 rounded-xl bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors flex items-center gap-2 text-sm font-medium whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>
                <button
                  type="button"
                  onClick={onNextTrack}
                  aria-label="Next track"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSettings({ volume: settings.volume > 0 ? 0 : 0.72 })}
                aria-label={settings.volume === 0 ? 'Unmute' : 'Mute'}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                {settings.volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Volume + Quick Track Switch + Upload & Save Song */}
            <div className="pt-4 border-t border-stone-200 dark:border-stone-800 space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-xs text-stone-500 dark:text-stone-400 w-14">Volume</span>
                <input
                  type="range"
                  aria-label="Music volume"
                  min={0}
                  max={1}
                  step={0.02}
                  value={settings.volume}
                  onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                  className="flex-1 accent-amber-600 cursor-pointer h-1.5"
                />
                <span className="text-xs font-mono-num text-stone-500 dark:text-stone-400 w-9 text-right">
                  {Math.round(settings.volume * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="quick-track" className="sr-only">
                  Select track
                </label>
                <select
                  id="quick-track"
                  value={currentTrack.id}
                  onChange={(e) => onSelectTrack(e.target.value)}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 text-xs font-medium text-stone-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.kind === 'uploaded' ? 'Saved: ' : ''}
                      {t.title}
                    </option>
                  ))}
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium text-stone-800 dark:text-stone-100 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'Saving...' : 'Upload Song'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Daily Progress & Streak Snapshot */}
          <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5 sm:p-6 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
                Daily Progress &amp; Streaks
              </h2>
              <button
                type="button"
                onClick={onGoToProgress}
                className="text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0 min-h-[36px] px-2"
              >
                Full Stats
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-stone-600 dark:text-stone-400">
                    Today&apos;s Saved Goal
                  </span>
                  <span className="font-mono-num font-medium text-stone-900 dark:text-stone-100">
                    {stats.todayJaps} / {settings.dailyGoalJaps} japs ({goalPct}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                  <div
                    className="h-full bg-amber-600 dark:bg-amber-500 transition-all duration-300"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-3 border-t border-stone-200 dark:border-stone-800">
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">Current Streak</div>
                  <div className="font-mono-num text-xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
                    {stats.currentStreak}d
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">Best Streak</div>
                  <div className="font-mono-num text-xl font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                    {stats.bestStreak}d
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-500 dark:text-stone-400">Best Day</div>
                  <div className="font-mono-num text-xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
                    {stats.bestDayJaps}
                  </div>
                </div>
              </div>

              <p className="text-xs text-stone-500 dark:text-stone-400">
                {stats.practicedToday
                  ? 'Today is recorded in your streak. Save additional rounds anytime.'
                  : 'Save at least one round today to record your daily practice streak.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
