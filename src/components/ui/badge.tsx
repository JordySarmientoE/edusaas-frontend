import type { PropsWithChildren } from 'react';
import { cn } from '../../lib/utils';

type BadgeVariant = 'default' | 'success' | 'warning';

const variantClasses: Record<BadgeVariant, string> = {
  default: 'bg-brand-primary/10 text-brand-primary',
  success: 'bg-emerald-100 text-emerald-700',
  warning: 'bg-amber-100 text-amber-700'
};

export function Badge({
  children,
  className,
  variant = 'default'
}: PropsWithChildren<{ className?: string; variant?: BadgeVariant }>) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
