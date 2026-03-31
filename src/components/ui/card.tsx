import type { PropsWithChildren } from 'react';
import { cn } from '../../lib/utils';

export function Card({ children, className }: PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        'min-w-0 max-w-full rounded-[28px] border border-white/70 bg-white/90 p-6 shadow-soft',
        className
      )}
    >
      {children}
    </div>
  );
}
