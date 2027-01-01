import { cn } from '../../lib/utils';

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
}

export function Checkbox({
  checked,
  indeterminate = false,
  onChange,
  label,
  className,
}: CheckboxProps) {
  return (
    <input
      type="checkbox"
      ref={(el) => {
        if (el) el.indeterminate = indeterminate && !checked;
      }}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      // Rows and cards are clickable and draggable; keep those from firing here
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      aria-label={label}
      title={label}
      className={cn('w-4 h-4 shrink-0 cursor-pointer accent-[#2c1f5e]', className)}
    />
  );
}
