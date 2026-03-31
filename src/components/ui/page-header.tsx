import type { PropsWithChildren } from 'react';

export function PageHeader({
  title,
  description,
  children
}: PropsWithChildren<{ title: string; description: string }>) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-2xl font-semibold text-ink">{title}</h1>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>
      {children}
    </div>
  );
}
