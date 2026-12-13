import React from 'react';
import { BookOpen, Disc3, Flame, Sparkles } from 'lucide-react';
import { AppTab } from '../types/sadhana';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'practice', label: 'Practice', icon: Sparkles },
  { id: 'music', label: 'Music', icon: Disc3 },
  { id: 'progress', label: 'Progress', icon: Flame },
  { id: 'journal', label: 'Journal', icon: BookOpen },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-stone-200 dark:border-stone-800 bg-[#FAF9F6]/95 dark:bg-[#111315]/95 backdrop-blur-md"
    >
      <div className="grid grid-cols-4 h-full max-w-md mx-auto">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 ${
                active
                  ? 'text-amber-700 dark:text-amber-400 font-semibold'
                  : 'text-stone-500 dark:text-stone-400 font-medium'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
