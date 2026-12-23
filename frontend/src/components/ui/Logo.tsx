import { cn } from '../../lib/utils';

export function Logo({
  size = 32,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      fill="none"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#2c1f5e" />
      <path
        d="M22.5 12.2a8.2 8.2 0 1 0 0 15.6"
        stroke="#ffffff"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M28 15v10M23 20h10"
        stroke="#e8590c"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
