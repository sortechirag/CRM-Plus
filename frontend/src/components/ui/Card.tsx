import React from 'react';
import { cn } from '../../lib/utils';

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'bg-white border border-[#e5e7eb] rounded-[8px] shadow-[0_1px_2px_rgba(16,24,40,0.05)]',
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 px-[18px] py-[14px] border-b border-[#e5e7eb]',
        className
      )}
    >
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-[#111827] m-0">{title}</h3>
        {subtitle && <p className="text-xs text-[#6b7280] mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({
  children,
  className,
  flush = false,
}: {
  children: React.ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <div className={cn(flush ? 'p-0' : 'px-[18px] py-4', className)}>
      {children}
    </div>
  );
}
