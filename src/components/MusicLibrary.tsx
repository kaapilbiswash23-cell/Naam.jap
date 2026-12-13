import React, { useRef, useState } from 'react';
import {
  Disc3,
  Pause,
  Play,
  Repeat,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AppSettings, TrackItem } from '../types/sadhana';
import { formatDuration } from '../utils/storage';

interface MusicLibraryProps {
  tracks: TrackItem[];
  currentTrack: TrackItem;
  settings: AppSettings;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  onSelectAndPlayTrack: (trackId: string) => void;
  onTogglePlay: () => void;
  onSeek: (sec: number) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUploadFiles: (files: FileList | null) => Promise<void>;
  onDeleteSong: (trackId: string) => Promise<void>;
}

const COVER_IMAGE_URL = `${import.meta.env.BASE_URL}src/assets/images/meditation_sanctuary_cover_1796574314888.jpg`;

export const MusicLibrary: React.FC<MusicLibraryProps> = ({
  tracks,
  currentTrack,
  settings,
  isPlaying,
  currentTime,
  duration,
  audioError,
  onSelectAndPlayTrack,
  onTogglePlay,
  onSeek,
  onUpdateSettings,
  onUploadFiles,
  onDeleteSong,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const savedSongs = tracks.filter((t) => t.kind === 'uploaded');
  const builtInTracks = tracks.filter((t) => t.kind === 'built-in');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setUploadNotice(null);
    try {
      await onUploadFiles(files);
      setUploadNotice(
        `${files.length} ${files.length === 1 ? 'song' : 'songs'} saved permanently in your browser library.`
      );
    } catch {
      setUploadNotice('Could not save audio file. Please try an MP3, WAV, M4A, or OGG file.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    await handleFiles(e.dataTransfer.files);
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
            Sacred Music &amp; Saved Songs
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Add your own bhajan, kirtan, or meditation song—saved offline in your browser for daily practice
          </p>
        </div>
      </div>

      {/* Top Row: Active Deck + Upload Dropzone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Active Deck (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden shrink-0 border border-stone-200 dark:border-stone-800 bg-stone-900 flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={COVER_IMAGE_URL}
                  alt="Meditation singing bowl and rudraksha mala"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Disc3 className="w-8 h-8 text-amber-500" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
                {currentTrack.kind === 'uploaded' ? 'Saved Song' : 'Built-in Soundscape'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-stone-900 dark:text-stone-50 truncate mt-0.5">
                {currentTrack.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-1">
                {currentTrack.subtitle}
              </p>
            </div>
          </div>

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
              <div className="flex justify-between text-xs font-mono-num text-stone-500 dark:text-stone-400">
                <span>{formatDuration(currentTime)}</span>
                <span>{duration > 0 ? formatDuration(duration) : '--:--'}</span>
              </div>
            </div>
          ) : (
            <div className="flex justify-between text-xs font-mono-num text-stone-500 dark:text-stone-400 py-2 border-y border-stone-100 dark:border-stone-800/80">
              <span>Live synthesized meditative resonance</span>
              <span>{formatDuration(currentTime)}</span>
            </div>
          )}

          {audioError && (
            <p className="text-xs text-red-600 dark:text-red-400">{audioError}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onTogglePlay}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ loopTrack: !settings.loopTrack })}
                aria-label="Toggle loop track"
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  settings.loopTrack
                    ? 'border-amber-600/50 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                    : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                }`}
              >
                <Repeat className="w-4 h-4" />
                <span>{settings.loopTrack ? 'Loop On' : 'Loop Off'}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 flex-1 max-w-[220px]">
              <button
                type="button"
                onClick={() => onUpdateSettings({ volume: settings.volume > 0 ? 0 : 0.72 })}
                aria-label="Toggle mute"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-stone-600 dark:text-stone-300"
              >
                {settings.volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Master volume"
                min={0}
                max={1}
                step={0.02}
                value={settings.volume}
                onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) })}
                className="w-full accent-amber-600 cursor-pointer h-1.5"
              />
            </div>
          </div>

          {/* Tanpura Accompaniment Layer Option for Uploaded Songs */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-stone-800 dark:text-stone-200">
                Layer Gentle Tanpura Drone
              </div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                Plays softly beneath your saved song during Naam Jap
              </div>
            </div>
            <div className="flex items-center gap-3">
              {settings.tanpuraBedEnabled && (
                <input
                  type="range"
                  aria-label="Tanpura layer volume"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={settings.tanpuraBedVolume}
                  onChange={(e) => onUpdateSettings({ tanpuraBedVolume: Number(e.target.value) })}
                  className="w-24 accent-amber-600 cursor-pointer h-1.5"
                />
              )}
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ tanpuraBedEnabled: !settings.tanpuraBedEnabled })
                }
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                  settings.tanpuraBedEnabled
                    ? 'border-amber-600 bg-amber-600 text-white dark:bg-amber-500 dark:text-stone-950'
                    : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'
                }`}
              >
                {settings.tanpuraBedEnabled ? 'Enabled' : 'Off'}
              </button>
            </div>
          </div>
        </div>

        {/* Upload & Save Song Dropzone (5 cols) */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`lg:col-span-5 rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors ${
            isDragging
              ? 'border-amber-600 bg-amber-50/50 dark:bg-amber-950/20'
              : 'border-stone-300 dark:border-stone-700 bg-white dark:bg-[#17191C]'
          }`}
        >
          <div className="w-12 h-12 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-amber-700 dark:text-amber-400">
            <Upload className="w-5 h-5" />
          </div>
          <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50 mt-4">
            Save Your Song
          </h3>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1.5 max-w-xs leading-relaxed">
            Drop an MP3, WAV, M4A, or OGG bhajan file here. It stays saved locally in your browser even after refresh.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            multiple
            onChange={(e) => {
              void handleFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-sm font-medium transition-colors whitespace-nowrap"
          >
            {uploading ? 'Saving Song...' : 'Choose Audio File'}
          </button>

          {uploadNotice && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">{uploadNotice}</p>
          )}
        </div>
      </div>

      {/* Saved Songs List */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
          <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
            Your Saved Songs ({savedSongs.length})
          </h3>
        </div>

        {savedSongs.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              No personal songs saved yet. Upload any audio file above to play and save it for your Naam Jap sessions.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {savedSongs.map((song) => {
              const active = currentTrack.id === song.id;
              return (
                <div
                  key={song.id}
                  className={`px-5 sm:px-6 py-4 flex items-center justify-between gap-4 transition-colors ${
                    active ? 'bg-amber-50/50 dark:bg-amber-950/20' : 'hover:bg-stone-50 dark:hover:bg-stone-900/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectAndPlayTrack(song.id)}
                    className="flex items-center gap-4 text-left min-w-0 flex-1 min-h-[44px]"
                  >
                    <span
                      className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                        active && isPlaying
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200'
                      }`}
                    >
                      {active && isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                        {song.title}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5 font-mono-num">
                        {song.durationSec ? formatDuration(song.durationSec) : 'Audio'} ·{' '}
                        {song.subtitle} · Played {song.playCount}×
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => void onDeleteSong(song.id)}
                    aria-label={`Delete ${song.title}`}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Built-in Sacred Soundscapes */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800">
          <h3 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
            Built-in Sacred Soundscapes
          </h3>
        </div>
        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          {builtInTracks.map((track) => {
            const active = currentTrack.id === track.id;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectAndPlayTrack(track.id)}
                className={`w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left transition-colors min-h-[60px] ${
                  active ? 'bg-amber-50/50 dark:bg-amber-950/20' : 'hover:bg-stone-50 dark:hover:bg-stone-900/50'
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      active && isPlaying
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200'
                    }`}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                      {track.title}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                      {track.subtitle}
                    </div>
                  </div>
                </div>
                <span className="text-xs text-stone-500 dark:text-stone-400 shrink-0 whitespace-nowrap">
                  {active && isPlaying ? 'Playing' : 'Continuous'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
