import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface AppLayoutProps {
  crumbs: string[];
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function AppLayout({ crumbs, actions, children }: AppLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[#f6f7f9]">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          crumbs={crumbs}
          onOpenMenu={() => setMenuOpen(true)}
          actions={actions}
        />
        <main className="px-7 py-6 pb-12 max-lg:px-4 flex-1 w-full max-w-[1440px]">
          {children}
        </main>
      </div>
    </div>
  );
}
