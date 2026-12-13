import React, { useMemo, useState } from 'react';
import { AppSettings, ProgressStats } from '../types/sadhana';
import { addDaysToKey, formatReadableDuration, parseDateKey, toDateKey } from '../utils/storage';

interface ProgressAnalyticsProps {
  stats: ProgressStats;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onGoToPractice: () => void;
}

const DAWN_BANNER_URL = `${import.meta.env.BASE_URL}src/assets/images/sacred_dawn_sanctuary_1796574314874.jpg`;

export const ProgressAnalytics: React.FC<ProgressAnalyticsProps> = ({
  stats,
  settings,
  onUpdateSettings,
  onGoToPractice,
}) => {
  const [bannerFailed, setBannerFailed] = useState(false);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));
  const [customGoalInput, setCustomGoalInput] = useState('');

  // Last 7 days bar series
  const last7Days = useMemo(() => {
    const today = toDateKey(new Date());
    const days: { dateKey: string; label: string; japs: number; malas: number; durationSec: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const key = addDaysToKey(today, -i);
      const dt = parseDateKey(key);
      const agg = stats.dailyMap[key];
      days.push({
        dateKey: key,
        label: dt.toLocaleDateString(undefined, { weekday: 'short' }),
        japs: agg?.japs ?? 0,
        malas: agg?.malas ?? 0,
        durationSec: agg?.durationSec ?? 0,
      });
    }
    return days;
  }, [stats.dailyMap]);

  const max7DayJaps = useMemo(
    () => Math.max(settings.dailyGoalJaps, ...last7Days.map((d) => d.japs), 108),
    [last7Days, settings.dailyGoalJaps]
  );

  // 84-day (12-week) consistency grid
  const heatmapDays = useMemo(() => {
    const today = toDateKey(new Date());
    const cells: { dateKey: string; japs: number; malas: number; durationSec: number }[] = [];
    for (let i = 83; i >= 0; i--) {
      const key = addDaysToKey(today, -i);
      const agg = stats.dailyMap[key];
      cells.push({
        dateKey: key,
        japs: agg?.japs ?? 0,
        malas: agg?.malas ?? 0,
        durationSec: agg?.durationSec ?? 0,
      });
    }
    return cells;
  }, [stats.dailyMap]);

  const selectedDayInfo = stats.dailyMap[selectedDateKey];
  const selectedDayDate = parseDateKey(selectedDateKey).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleApplyCustomGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.round(Number(customGoalInput));
    if (n >= 1 && n <= 100000) {
      onUpdateSettings({ dailyGoalJaps: n });
      setCustomGoalInput('');
    }
  };

  const todayGoalPct = Math.min(
    100,
    Math.round((stats.todayJaps / Math.max(1, settings.dailyGoalJaps)) * 100)
  );

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-8">
      {/* Atmospheric Dawn Sanctuary Header Card */}
      <div className="relative rounded-2xl overflow-hidden border border-stone-200 dark:border-stone-800 min-h-[200px] sm:min-h-[240px] flex items-end bg-stone-900">
        {!bannerFailed ? (
          <img
            src={DAWN_BANNER_URL}
            alt="Serene dawn meditation alcove beside still water"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/15"
        />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
              Daily Progress, Streaks &amp; Bests
            </h1>
            <p className="text-sm text-stone-200 mt-1">
              Lifetime total: {stats.totalLifetimeJaps.toLocaleString()} japs ·{' '}
              {stats.totalLifetimeMalas} malas ·{' '}
              {formatReadableDuration(stats.totalLifetimeDurationSec)} across {stats.totalSessions}{' '}
              sessions
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToPractice}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Continue Practice
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Current Streak
          </div>
          <div className="font-mono-num text-3xl font-semibold text-stone-900 dark:text-stone-50 mt-2">
            {stats.currentStreak} {stats.currentStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-2">
            {stats.practicedToday ? 'Today completed' : 'Save a round today'}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Best Streak
          </div>
          <div className="font-mono-num text-3xl font-semibold text-amber-700 dark:text-amber-400 mt-2">
            {stats.bestStreak} {stats.bestStreak === 1 ? 'day' : 'days'}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-2">
            All-time consecutive record
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Best Single Day
          </div>
          <div className="font-mono-num text-3xl font-semibold text-stone-900 dark:text-stone-50 mt-2">
            {stats.bestDayJaps.toLocaleString()}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-2">
            {stats.bestDayDate
              ? `${stats.bestDayMalas} malas · ${stats.bestDayDate}`
              : 'No saved days yet'}
          </div>
        </div>

        <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-5">
          <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
            Longest Meditation
          </div>
          <div className="font-mono-num text-3xl font-semibold text-stone-900 dark:text-stone-50 mt-2">
            {formatReadableDuration(stats.longestSessionSec)}
          </div>
          <div className="text-xs text-stone-500 dark:text-stone-400 mt-2">
            Today: {stats.todayJaps} japs ({todayGoalPct}% goal)
          </div>
        </div>
      </div>

      {/* Daily Goal & 7-Day Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* 7-Day Daily Jap Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-6">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
              Last 7 Days
            </h2>
            <span className="text-xs font-mono-num text-stone-500 dark:text-stone-400">
              Goal: {settings.dailyGoalJaps} japs/day
            </span>
          </div>

          <div className="mt-6 h-48 flex items-end justify-between gap-3 pt-4 border-b border-stone-200 dark:border-stone-800 pb-2">
            {last7Days.map((day) => {
              const heightPct = Math.max(4, Math.round((day.japs / max7DayJaps) * 100));
              const metGoal = day.japs >= settings.dailyGoalJaps;
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  className="flex-1 h-full flex flex-col items-center justify-end gap-2 group focus-visible:outline-none"
                >
                  <span className="text-[11px] font-mono-num text-stone-500 dark:text-stone-400">
                    {day.japs > 0 ? day.japs : ''}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end">
                    <div
                      style={{ height: day.japs > 0 ? `${heightPct}%` : '4px' }}
                      className={`w-full rounded-t-md transition-all ${
                        day.japs === 0
                          ? 'bg-stone-100 dark:bg-stone-800'
                          : metGoal
                            ? 'bg-amber-600 dark:bg-amber-500'
                            : 'bg-stone-400 dark:bg-stone-600'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <div className="flex justify-between gap-3 pt-2">
            {last7Days.map((day) => (
              <div
                key={day.dateKey}
                className="flex-1 text-center text-xs text-stone-500 dark:text-stone-400"
              >
                {day.label}
              </div>
            ))}
          </div>
        </div>

        {/* Daily Goal Target Setting (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
              Daily Sankalpa (Goal)
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
              Choose your daily Naam Jap target in multiples of 108 (1 Mala) or a custom count.
            </p>

            <div className="grid grid-cols-2 gap-2.5 mt-5">
              {[
                { label: '1 Mala (108)', japs: 108 },
                { label: '3 Malas (324)', japs: 324 },
                { label: '5 Malas (540)', japs: 540 },
                { label: '10 Malas (1080)', japs: 1080 },
              ].map((preset) => {
                const active = settings.dailyGoalJaps === preset.japs;
                return (
                  <button
                    key={preset.japs}
                    type="button"
                    onClick={() => onUpdateSettings({ dailyGoalJaps: preset.japs })}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                        : 'border-stone-200 dark:border-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-900'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleApplyCustomGoal} className="flex gap-2 pt-4 border-t border-stone-200 dark:border-stone-800">
            <input
              type="number"
              min={1}
              max={100000}
              value={customGoalInput}
              onChange={(e) => setCustomGoalInput(e.target.value)}
              placeholder={`Custom target (current ${settings.dailyGoalJaps})`}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 py-2 rounded-lg bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 text-xs font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors whitespace-nowrap"
            >
              Set Goal
            </button>
          </form>
        </div>
      </div>

      {/* 84-Day (12-Week) Consistency Heatmap */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
              12-Week Consistency
            </h2>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Select any day to inspect saved japs, malas, and meditation duration
            </p>
          </div>
          <div className="text-xs text-stone-600 dark:text-stone-300 font-mono-num">
            {selectedDayDate}:{' '}
            {selectedDayInfo
              ? `${selectedDayInfo.japs} japs · ${selectedDayInfo.malas} malas · ${formatReadableDuration(selectedDayInfo.durationSec)}`
              : 'No saved practice'}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-12 sm:grid-cols-14 md:grid-cols-[repeat(21,minmax(0,1fr))] gap-1.5">
          {heatmapDays.map((cell) => {
            const ratio = cell.japs / Math.max(1, settings.dailyGoalJaps);
            const selected = selectedDateKey === cell.dateKey;
            let tone = 'bg-stone-100 dark:bg-stone-800/80';
            if (cell.japs > 0 && ratio < 0.5) {
              tone = 'bg-amber-200 dark:bg-amber-900/50';
            } else if (ratio >= 0.5 && ratio < 1) {
              tone = 'bg-amber-400 dark:bg-amber-700';
            } else if (ratio >= 1) {
              tone = 'bg-amber-600 dark:bg-amber-500';
            }

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(cell.dateKey)}
                title={`${cell.dateKey}: ${cell.japs} japs`}
                aria-label={`${cell.dateKey}: ${cell.japs} japs`}
                className={`aspect-square rounded-sm ${tone} ${
                  selected ? 'ring-2 ring-stone-900 dark:ring-stone-100 ring-offset-1 dark:ring-offset-[#17191C]' : ''
                } transition-transform hover:scale-110`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
};
