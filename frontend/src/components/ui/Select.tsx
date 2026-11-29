import React from 'react';
import { cn } from '../../lib/utils';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  requiredMark?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, requiredMark, className, id, children, ...props }, ref) => {
    const selectId = id || props.name;
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={selectId}
            className="block text-[12.5px] font-medium text-[#374151] mb-1.5"
          >
            {label}
            {requiredMark && <span className="text-[#b91c1c]"> *</span>}
          </label>
        )}
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full h-[34px] px-2.5 rounded-[6px] border border-[#d1d5db] text-[13.5px] text-[#111827] bg-white outline-none shadow-[0_1px_2px_rgba(16,24,40,0.05)] cursor-pointer transition-colors focus:border-[#2c1f5e] focus:ring-3 focus:ring-[#2c1f5e]/15 disabled:bg-[#f9fafb] disabled:text-[#6b7280]',
            error && 'border-[#b91c1c]',
            className
          )}
          {...props}
        >
          {children}
        </select>
        {error && <p className="text-xs text-[#b91c1c] mt-1">{error}</p>}
      </div>
    );
  }
);
Select.displayName = 'Select';
