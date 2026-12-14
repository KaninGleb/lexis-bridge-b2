import React from 'react';

interface TooltipIconButtonProps {
  onClick: () => void;
  tooltip: string;
  ariaLabel?: string;
  disabled?: boolean;
  variant?: 'neutral' | 'primary' | 'danger' | 'ghost';
  size?: 'sm' | 'md';
  children: React.ReactNode;
}

export function TooltipIconButton({
  onClick,
  tooltip,
  ariaLabel,
  disabled = false,
  variant = 'neutral',
  size = 'md',
  children,
}: TooltipIconButtonProps) {
  const sizeClass = size === 'sm' ? 'h-8 min-w-[34px] px-2' : 'h-9 min-w-[38px] px-2.5';

  const variantClass =
    variant === 'primary'
      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 text-[#1D4ED8] dark:text-[#60A5FA] border border-[#BFDBFE] dark:border-[#1E3A8A] hover:bg-[#DBEAFE] dark:hover:bg-[#1E3A8A]/70'
      : variant === 'danger'
        ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/45 text-[#DC2626] dark:text-[#F87171] border border-[#FECACA] dark:border-[#991B1B] hover:bg-[#FEE2E2] dark:hover:bg-[#7F1D1D]/70'
        : variant === 'ghost'
          ? 'bg-transparent text-[#475569] dark:text-[#94A3B8] border border-transparent hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#1D4ED8] dark:hover:text-[#60A5FA]'
          : 'bg-white dark:bg-[#1E293B] text-[#0F172A] dark:text-[#F1F5F9] border border-[#E2E8F0] dark:border-[#334155] hover:bg-[#F1F5F9] dark:hover:bg-[#334155]/70';

  return (
    <div className="relative inline-flex group shrink-0">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel || tooltip}
        className={`inline-flex items-center justify-center rounded-lg transition-colors disabled:opacity-50 cursor-pointer shrink-0 ${sizeClass} ${variantClass}`}
      >
        {children}
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 z-40"
      >
        {tooltip}
      </span>
    </div>
  );
}
