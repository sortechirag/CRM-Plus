import React from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  requiredMark?: boolean;
  icon?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, requiredMark, icon, className, id, ...props }, ref) => {
    const inputId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[12.5px] font-medium text-[#374151] mb-1.5"
          >
            {label}
            {requiredMark && <span className="text-[#b91c1c]"> *</span>}
          </label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af] pointer-events-none">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={cn(
              'w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] text-[13.5px] text-[#111827] bg-white outline-none shadow-[0_1px_2px_rgba(16,24,40,0.05)] transition-colors placeholder:text-[#9ca3af] focus:border-[#2c1f5e] focus:ring-3 focus:ring-[#2c1f5e]/15 disabled:bg-[#f9fafb] disabled:text-[#6b7280] disabled:cursor-not-allowed',
              icon && 'pl-8',
              error && 'border-[#b91c1c] focus:border-[#b91c1c] focus:ring-[#b91c1c]/15',
              className
            )}
            {...props}
          />
        </div>
        {error && <p className="text-xs text-[#b91c1c] mt-1">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
