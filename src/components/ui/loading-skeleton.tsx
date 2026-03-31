export function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 animate-pulse rounded-2xl bg-slate-200" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 animate-pulse rounded-[28px] bg-slate-200" />
        <div className="h-36 animate-pulse rounded-[28px] bg-slate-200" />
        <div className="h-36 animate-pulse rounded-[28px] bg-slate-200" />
      </div>
    </div>
  );
}
