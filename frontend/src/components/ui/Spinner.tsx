import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export function Spinner({
  size = 'md',
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-8 h-8',
  };
  return (
    <Loader2
      className={cn('animate-spin text-[#2c1f5e]', sizes[size], className)}
    />
  );
}
