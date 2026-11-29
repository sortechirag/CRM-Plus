import React from 'react';
import { cn } from '../../lib/utils';

interface StatProps {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'brand' | 'accent' | 'success' | 'danger';
  onClick?: () => void;
}

export function Stat({
  label,
  value,
  hint,
  icon,
  tone = 'brand',
  onClick,
}: StatProps) {
  const iconTones = {
    brand: 'bg-[#f4f2fa] text-[#2c1f5e]',
    accent: 'bg-[#fff4ec] text-[#e8590c]',
    success: 'bg-[#f0fdf4] text-[#15803d]',
    danger: 'bg-[#fef2f2] text-[#b91c1c]',
  };

  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'bg-white border border-[#e5e7eb] rounded-[8px] px-4 py-3.5 text-left shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors',
        onClick && 'cursor-pointer hover:border-[#d1d5db]'
      )}
    >
      <div className="text-[12.5px] text-[#6b7280] font-medium flex items-center gap-1.5">
        {icon && (
          <span
            className={cn(
              'w-[26px] h-[26px] rounded-[7px] inline-flex items-center justify-center shrink-0',
              iconTones[tone]
            )}
          >
            {icon}
          </span>
        )}
        <span>{label}</span>
      </div>
      <div className="text-2xl font-semibold text-[#111827] tracking-tight mt-1 tabular leading-tight">
        {value}
      </div>
      {hint && <div className="text-xs text-[#6b7280] mt-0.5">{hint}</div>}
    </Comp>
  );
}
