import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

type ToastKind = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = Date.now() + Math.random();
    setItems((prev) => [...prev, { id, message, kind }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismiss = (id: number) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed right-5 bottom-5 z-[120] flex flex-col gap-2 items-end pointer-events-none">
        {items.map((item) => {
          const Icon =
            item.kind === 'success'
              ? CheckCircle2
              : item.kind === 'error'
              ? AlertCircle
              : Info;
          const iconColor =
            item.kind === 'success'
              ? 'text-[#15803d]'
              : item.kind === 'error'
              ? 'text-[#b91c1c]'
              : 'text-[#2c1f5e]';

          return (
            <div
              key={item.id}
              className={cn(
                'pointer-events-auto flex items-center gap-2.5 bg-white border border-[#e5e7eb] rounded-[8px] px-3.5 py-2.5 shadow-[0_4px_12px_rgba(16,24,40,0.08)] text-[13px] text-[#111827] max-w-sm'
              )}
            >
              <Icon className={cn('w-[18px] h-[18px] shrink-0', iconColor)} />
              <span className="flex-1">{item.message}</span>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                className="text-[#9ca3af] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
