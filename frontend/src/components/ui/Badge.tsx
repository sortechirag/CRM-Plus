import React from 'react';
import { cn } from '../../lib/utils';

export type BadgeVariant =
  | 'default'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger'
  | 'accent';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function Badge({
  children,
  variant = 'default',
  dot = false,
  className,
  style,
}: BadgeProps) {
  const variants: Record<BadgeVariant, string> = {
    default: 'bg-[#f9fafb] text-[#4b5563] border-[#e5e7eb]',
    brand: 'bg-[#f4f2fa] text-[#2c1f5e] border-[#e8e4f4]',
    success: 'bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]',
    warning: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]',
    danger: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]',
    accent: 'bg-[#fff4ec] text-[#e8590c] border-[#fed7aa]',
  };

  return (
    <span
      style={style}
      className={cn(
        'inline-flex items-center gap-1.5 h-[22px] px-2 rounded-full text-xs font-medium whitespace-nowrap border',
        variants[variant],
        className
      )}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
