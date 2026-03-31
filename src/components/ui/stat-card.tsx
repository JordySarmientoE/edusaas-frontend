import { ArrowUpRight } from 'lucide-react';
import { Card } from './card';

interface StatCardProps {
  label: string;
  value: string;
  hint: string;
}

export function StatCard({ label, value, hint }: StatCardProps) {
  return (
    <Card className="bg-gradient-to-br from-white via-white to-brand-primary/10">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{value}</p>
        </div>
        <div className="rounded-2xl bg-brand-primary/10 p-3 text-brand-primary">
          <ArrowUpRight className="h-5 w-5" />
        </div>
      </div>
      <p className="mt-4 text-sm text-slate-500">{hint}</p>
    </Card>
  );
}
