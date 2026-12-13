import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DraftSession, MantraItem, TrackItem } from '../types/sadhana';
import { formatDuration } from '../utils/storage';

interface SaveSessionModalProps {
  isOpen: boolean;
  draft: DraftSession;
  mantra: MantraItem;
  currentTrack: TrackItem;
  onClose: () => void;
  onConfirmSave: (note: string, manualDurationMin?: number) => void;
}

export const SaveSessionModal: React.FC<SaveSessionModalProps> = ({
  isOpen,
  draft,
  mantra,
  currentTrack,
  onClose,
  onConfirmSave,
}) => {
  const [note, setNote] = useState('');
  const [customMinutes, setCustomMinutes] = useState('');

  if (!isOpen) return null;

  const canSave = draft.totalSessionJaps > 0 || draft.elapsedSec >= 10 || Number(customMinutes) > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMin = customMinutes.trim() ? Math.max(1, Math.round(Number(customMinutes))) : undefined;
    onConfirmSave(note.trim(), parsedMin);
    setNote('');
    setCustomMinutes('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-session-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#17191C] border border-stone-200 dark:border-stone-800 p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h2 id="save-session-title" className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50">
            Save Sadhana Session
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
          {mantra.name} · {currentTrack.title}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 py-4 border-y border-stone-200 dark:border-stone-800">
          <div>
            <div className="text-xs text-stone-500 dark:text-stone-400">Japs</div>
            <div className="font-mono-num text-xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
              {draft.totalSessionJaps}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-500 dark:text-stone-400">Malas</div>
            <div className="font-mono-num text-xl font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
              {draft.malasInSession}
            </div>
          </div>
          <div>
            <div className="text-xs text-stone-500 dark:text-stone-400">Timer</div>
            <div className="font-mono-num text-xl font-semibold text-stone-900 dark:text-stone-50 mt-0.5">
              {formatDuration(draft.elapsedSec)}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {draft.elapsedSec < 60 && (
            <div>
              <label
                htmlFor="manual-minutes"
                className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
              >
                Meditation Minutes (optional override)
              </label>
              <input
                id="manual-minutes"
                type="number"
                min={1}
                max={480}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                placeholder="e.g. 15"
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="session-note"
              className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1.5"
            >
              Reflection Note (optional)
            </label>
            <textarea
              id="session-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="How did your mind settle during this session?"
              className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-stone-900 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-amber-600 resize-none"
            />
          </div>

          {!canSave && (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Count at least 1 Naam Jap, meditate for 10 seconds, or enter meditation minutes to save.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-stone-200 dark:border-stone-700 text-sm font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-sm font-medium disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              Save to Progress
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
