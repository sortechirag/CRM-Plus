import React from 'react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'default' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'default',
      loading = false,
      icon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const base =
      'inline-flex items-center justify-center gap-1.5 font-medium leading-none rounded-[6px] border border-transparent cursor-pointer whitespace-nowrap transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#2c1f5e] focus-visible:outline-offset-2';

    const variants = {
      primary:
        'bg-[#2c1f5e] text-white shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[#221749]',
      secondary:
        'bg-white text-[#111827] border-[#d1d5db] shadow-[0_1px_2px_rgba(16,24,40,0.05)] hover:bg-[#f9fafb]',
      ghost:
        'bg-transparent text-[#4b5563] hover:bg-[#f3f4f6] hover:text-[#111827]',
      danger: 'bg-[#b91c1c] text-white hover:bg-[#991b1b]',
    };

    const sizes = {
      sm: 'h-7 px-2.5 text-[12.5px]',
      default: 'h-[34px] px-3.5 text-[13px]',
      lg: 'h-10 px-[18px] text-sm',
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? <Spinner size="sm" className="text-current" /> : icon}
        {children}
      </button>
    );
  }
);
Button.displayName = 'Button';
