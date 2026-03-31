import { Link } from 'react-router-dom';
import { Card } from '../components/ui/card';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.16),_transparent_35%),linear-gradient(180deg,#f7fbff_0%,#edf4fb_100%)] px-5">
      <Card className="max-w-lg text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-primary">404</p>
        <h1 className="mt-4 text-4xl font-semibold text-ink">La ruta no existe</h1>
        <p className="mt-4 text-sm leading-6 text-slate-600">
          El shell ya está protegido, pero esta dirección todavía no forma parte de las vistas activas.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-2xl bg-gradient-to-r from-brand-primary to-brand-secondary px-5 text-sm font-semibold text-white shadow-soft transition hover:opacity-95"
        >
          Volver al dashboard
        </Link>
      </Card>
    </div>
  );
}
