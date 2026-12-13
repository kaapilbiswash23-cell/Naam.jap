import React, { useMemo, useRef, useState } from 'react';
import { Download, Search, Trash2, Upload } from 'lucide-react';
import { JapSession, MantraItem } from '../types/sadhana';
import { formatReadableDuration } from '../utils/storage';

interface SessionJournalProps {
  sessions: JapSession[];
  mantras: MantraItem[];
  onDeleteSession: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => boolean;
}

export const SessionJournal: React.FC<SessionJournalProps> = ({
  sessions,
  mantras,
  onDeleteSession,
  onExportBackup,
  onImportBackup,
}) => {
  const [mantraFilter, setMantraFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions
      .filter((s) => (mantraFilter === 'all' ? true : s.mantraId === mantraFilter))
      .filter((s) => {
        if (!q) return true;
        return (
          s.mantraName.toLowerCase().includes(q) ||
          s.trackTitle.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q) ||
          s.dateKey.includes(q)
        );
      })
      .sort((a, b) => b.timestamp - a.timestamp);
  }, [sessions, mantraFilter, query]);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const ok = onImportBackup(text);
    setImportStatus(ok ? 'Backup restored successfully.' : 'Invalid backup file format.');
    e.target.value = '';
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12 space-y-6">
      <div className="pb-6 border-b border-stone-200 dark:border-stone-800 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-stone-50">
            Saved Sessions &amp; Journal
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Every saved Naam Jap round, song played, and reflection note
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>

      {importStatus && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">{importStatus}</p>
      )}

      {/* Filter & Search Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, mantra, song, or date..."
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
          />
        </div>
        <select
          aria-label="Filter by mantra"
          value={mantraFilter}
          onChange={(e) => setMantraFilter(e.target.value)}
          className="min-h-[44px] sm:w-60 px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
        >
          <option value="all">All Mantras</option>
          {mantras.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Saved Sessions List */}
      <div className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#17191C] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm text-stone-600 dark:text-stone-400">
              {sessions.length === 0
                ? 'No saved sessions yet. Complete a Naam Jap round and click Save Session to start your log.'
                : 'No sessions match your current filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {filtered.map((s) => {
              const dt = new Date(s.timestamp);
              const formattedDate = dt.toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const formattedTime = dt.toLocaleTimeString(undefined, {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={s.id}
                  className="px-5 sm:px-6 py-4 flex items-start justify-between gap-4 hover:bg-stone-50/70 dark:hover:bg-stone-900/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {s.mantraName}
                      </span>
                      <span aria-hidden="true" className="text-stone-400">
                        ·
                      </span>
                      <span className="text-xs font-mono-num text-amber-700 dark:text-amber-400 font-medium">
                        {s.japsCount} japs ({s.malasCount} {s.malasCount === 1 ? 'mala' : 'malas'})
                      </span>
                      <span aria-hidden="true" className="text-stone-400">
                        ·
                      </span>
                      <span className="text-xs font-mono-num text-stone-500 dark:text-stone-400">
                        {formatReadableDuration(s.durationSec)}
                      </span>
                    </div>

                    <div className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                      {formattedDate} at {formattedTime} · Music: {s.trackTitle}
                    </div>

                    {s.note && (
                      <p className="text-sm text-stone-700 dark:text-stone-300 mt-2 leading-relaxed">
                        {s.note}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label="Delete session"
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
