import React from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';

interface FocusModeButtonProps {
  focusMode: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}

export function FocusModeButton({
  focusMode,
  onToggle,
  label,
  className = '',
}: FocusModeButtonProps) {
  const { pick } = usePreferences();

  return (
    <div className={`relative inline-flex group shrink-0 ${className}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={focusMode}
        aria-keyshortcuts="F"
        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          focusMode
            ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA] border-[#BFDBFE] dark:border-[#1E3A8A]'
            : 'bg-white dark:bg-[#111827] text-[#475569] dark:text-[#94A3B8] border-[#E2E8F0] dark:border-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
        }`}
      >
        {focusMode ? (
          <PanelLeftOpen className="w-3.5 h-3.5" />
        ) : (
          <PanelLeftClose className="w-3.5 h-3.5" />
        )}
        <span>{label}</span>
      </button>

      <span
        role="tooltip"
        aria-hidden="true"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 z-40"
      >
        {pick('Нажмите [F]', 'Press [F]')}
      </span>
    </div>
  );
}
