import {
  BarChart3,
  FileSpreadsheet,
  Kanban,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { cn, getInitials } from '../../lib/utils';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';

  const sections = [
    {
      label: 'Overview',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      ],
    },
    {
      label: 'Sales',
      items: [
        { to: '/leads', label: 'Leads', icon: Users },
        { to: '/pipeline', label: 'Pipeline', icon: Kanban },
      ],
    },
    {
      label: 'Operations',
      items: [
        { to: '/import', label: 'Import Leads', icon: FileSpreadsheet },
        ...(isAdmin ? [{ to: '/employees', label: 'Employees', icon: BarChart3 }] : []),
      ],
    },
    {
      label: 'System',
      items: [{ to: '/settings', label: 'Settings', icon: Settings }],
    },
  ];

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[#111827]/35 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'w-[232px] min-w-[232px] h-screen sticky top-0 bg-white border-r border-[#e5e7eb] flex flex-col z-40 transition-transform duration-200',
          'max-lg:fixed max-lg:left-0 max-lg:top-0 max-lg:shadow-[0_16px_40px_rgba(16,24,40,0.16)]',
          open ? 'max-lg:translate-x-0' : 'max-lg:-translate-x-full'
        )}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-[18px] border-b border-[#e5e7eb]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#2c1f5e] text-white flex items-center justify-center font-bold text-sm tracking-tight">
              CR
            </div>
            <div className="leading-tight">
              <strong className="block text-sm font-semibold text-[#2c1f5e]">
                CRM System
              </strong>
              <span className="text-[11.5px] text-[#6b7280]">
                Lead Management
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1 text-[#6b7280] hover:text-[#111827]"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-3.5 flex flex-col gap-0.5" aria-label="Main">
          {sections.map((section, idx) => (
            <div key={section.label} className={idx > 0 ? 'mt-2' : ''}>
              <div className="text-[11px] font-semibold text-[#9ca3af] uppercase tracking-[0.06em] px-2.5 pt-2 pb-1.5">
                {section.label}
              </div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      cn(
                        'relative w-full flex items-center gap-2.5 h-[34px] px-2.5 rounded-[6px] text-[13.5px] font-medium transition-colors',
                        isActive
                          ? 'bg-[#f4f2fa] text-[#2c1f5e] font-semibold before:content-[""] before:absolute before:-left-2.5 before:top-[7px] before:bottom-[7px] before:w-[3px] before:rounded-r-[3px] before:bg-[#e8590c]'
                          : 'text-[#4b5563] hover:bg-[#f3f4f6] hover:text-[#111827]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={cn(
                            'w-[17px] h-[17px] shrink-0',
                            isActive ? 'text-[#2c1f5e]' : 'text-[#9ca3af]'
                          )}
                        />
                        <span>{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* User Footer */}
        <div className="border-t border-[#e5e7eb] p-3">
          <div className="flex items-center gap-2.5 p-1.5 rounded-[6px]">
            <span className="w-8 h-8 rounded-full bg-[#e8e4f4] text-[#2c1f5e] text-xs font-semibold inline-flex items-center justify-center shrink-0">
              {getInitials(user?.name)}
            </span>
            <div className="flex-1 min-w-0 leading-tight">
              <strong className="block text-[13px] font-semibold text-[#111827] truncate">
                {user?.name || 'User'}
              </strong>
              <span className="text-xs text-[#6b7280] block truncate">
                {user?.role === 'ADMIN' ? 'Administrator' : `Employee · ${user?.leadAccess}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              title="Sign out"
              className="w-[30px] h-[30px] inline-flex items-center justify-center rounded-[6px] text-[#6b7280] hover:bg-[#fef2f2] hover:text-[#b91c1c] cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
