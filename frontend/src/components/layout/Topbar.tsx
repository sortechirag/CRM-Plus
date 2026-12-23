import { ChevronRight, Menu } from 'lucide-react';
import React from 'react';

interface TopbarProps {
  crumbs: string[];
  onOpenMenu: () => void;
  actions?: React.ReactNode;
}

export function Topbar({ crumbs, onOpenMenu, actions }: TopbarProps) {
  return (
    <header className="h-16 bg-white border-b border-[#e5e7eb] px-7 max-lg:px-4 flex items-center justify-between gap-4 sticky top-0 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="lg:hidden w-[30px] h-[30px] inline-flex items-center justify-center rounded-[6px] text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
        >
          <Menu className="w-[18px] h-[18px]" />
        </button>

        <nav className="flex items-center gap-1.5 text-[13px] text-[#6b7280] min-w-0" aria-label="Breadcrumb">
          <span className="max-sm:hidden">CRM Plus</span>
          {crumbs.map((c, idx) => (
            <React.Fragment key={`${c}-${idx}`}>
              <ChevronRight className="w-3.5 h-3.5 text-[#9ca3af] max-sm:hidden shrink-0" />
              {idx === crumbs.length - 1 ? (
                <strong className="text-[#111827] font-semibold truncate">{c}</strong>
              ) : (
                <span className="max-sm:hidden truncate">{c}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      {actions && <div className="flex items-center gap-2.5 shrink-0">{actions}</div>}
    </header>
  );
}
