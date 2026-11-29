import React from 'react';

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-10 px-6 text-center">
      {icon && (
        <div className="w-10 h-10 rounded-full bg-[#f4f2fa] text-[#2c1f5e] inline-flex items-center justify-center mb-3">
          {icon}
        </div>
      )}
      <div className="text-sm font-semibold text-[#111827]">{title}</div>
      {description && (
        <div className="text-[13px] text-[#6b7280] mt-1 max-w-sm mx-auto">
          {description}
        </div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
