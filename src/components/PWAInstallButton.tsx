import React, { useEffect, useState } from 'react';
import { Check, Copy, Download, ExternalLink, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }
  }, []);

  const isCapacitorNative =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
        ?.isNativePlatform?.()
    );

  if (isInstalled || isCapacitorNative) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="min-h-[40px] px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-2 text-xs font-medium whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600"
      >
        <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
        <span>Install App</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#17191C] border border-stone-200 dark:border-stone-800 p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4">
              <h3
                id="pwa-install-guide-title"
                className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-50"
              >
                Install JapMala App
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inIframe && (
              <div className="mt-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-50/70 dark:bg-amber-950/20 text-xs text-stone-700 dark:text-stone-200 leading-relaxed">
                Browsers block app installation inside an embedded preview frame. Open JapMala in its own browser tab first, then tap <strong>Install App</strong> or use your browser&apos;s install menu.
              </div>
            )}

            {inIframe && (
              <div className="mt-4 flex flex-col sm:flex-row gap-2">
                <a
                  href={currentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-stone-950 text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Open in New Tab</span>
                </a>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs sm:text-sm font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="w-4 h-4 text-amber-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
              </div>
            )}

            {isIOS ? (
              <div className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                <p className="font-medium text-stone-900 dark:text-stone-100 text-xs">
                  On iPhone / iPad (Safari):
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                  <li>Open the link in Safari using <strong>Open in New Tab</strong> above.</li>
                  <li>Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                </ol>
              </div>
            ) : (
              <div className="mt-4 space-y-2 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                <p className="font-medium text-stone-900 dark:text-stone-100 text-xs">
                  On Android, Windows, or macOS (Chrome / Edge):
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs">
                  <li>Open the app in its own browser tab using <strong>Open in New Tab</strong> above.</li>
                  <li>Click <strong>Install App</strong> inside the top bar, or choose <strong>Install JapMala</strong> / <strong>Add to Home screen</strong> from the browser menu.</li>
                </ol>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-xl bg-stone-900 dark:bg-stone-100 text-stone-50 dark:text-stone-900 text-sm font-medium hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-6 left-4 sm:left-6 z-50 flex items-center gap-2 rounded-xl border border-amber-700/40 bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Saved songs and Naam Jap remain available</span>
    </div>
  );
};
