import { School } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { useAuth } from '../../hooks/useAuth';
import { getRoleLabel } from '../../lib/role-labels';
import { useTheme } from '../../hooks/useTheme';

export function SelectContextPage() {
  const navigate = useNavigate();
  const { authStatus, memberships, completeLoginContext, logout } = useAuth();
  const { theme } = useTheme();
  const [selectedMembershipId, setSelectedMembershipId] = useState<string | null>(memberships[0]?.id ?? null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const selectedMembership = memberships.find((membership) => membership.id === selectedMembershipId) ?? null;

  if (authStatus === 'authenticated') {
    return <Navigate to="/" replace />;
  }

  if (authStatus !== 'pending_context') {
    return <Navigate to="/login" replace />;
  }

  async function handleContinue() {
    if (!selectedMembershipId) {
      setError('Selecciona cómo quieres ingresar');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      await completeLoginContext(selectedMembershipId);
      navigate('/');
    } catch {
      setError('No pudimos activar ese acceso. Intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(var(--color-primary),0.10),_transparent_32%),linear-gradient(180deg,#f8fbff_0%,#eef4fa_100%)] px-5 py-10">
      <div className="w-full max-w-4xl">
        <div className="mb-8 flex items-center justify-center gap-3">
          {theme.logoUrl ? (
            <img
              src={theme.logoUrl}
              alt={theme.schoolName}
              className="h-14 w-14 rounded-3xl object-cover shadow-soft"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-soft">
              <School className="h-7 w-7" />
            </div>
          )}
          <div>
            <p className="text-xl font-semibold text-ink">{theme.schoolName}</p>
            <p className="text-sm text-slate-500">Elige cómo quieres ingresar hoy</p>
          </div>
        </div>

        <Card className="p-8 md:p-10">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-primary">
                Selección de acceso
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-ink">Tus membresías disponibles</h2>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                Si estás en varios colegios o tienes más de un rol, elige la tarjeta con la que quieres trabajar ahora.
              </p>
              <div className="mt-4 inline-flex rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-600">
                {memberships.length} acceso{memberships.length === 1 ? '' : 's'} disponible
                {memberships.length === 1 ? '' : 's'}
              </div>
            </div>

            <Button className="self-start" variant="secondary" type="button" onClick={() => void logout()}>
              Volver a iniciar sesión
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {memberships.map((membership) => {
              const isSelected = membership.id === selectedMembershipId;

              return (
                <button
                  key={membership.id}
                  type="button"
                  onClick={() => setSelectedMembershipId(membership.id)}
                  className={[
                    'rounded-[28px] border p-5 text-left transition focus:outline-none focus:ring-2 focus:ring-brand-primary/30',
                    isSelected
                      ? 'border-brand-primary bg-gradient-to-br from-brand-primary/10 to-sky-100/70 shadow-soft'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                  ].join(' ')}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                        {getRoleLabel(membership.role)}
                      </p>
                      <h3 className="mt-3 text-xl font-semibold text-ink">
                        {membership.schoolName ?? 'Colegio sin nombre'}
                      </h3>
                    </div>
                    <div
                      className={[
                        'mt-1 h-5 w-5 rounded-full border-2 transition',
                        isSelected ? 'border-brand-primary bg-brand-primary' : 'border-slate-300 bg-white'
                      ].join(' ')}
                    />
                  </div>
                  <p className="mt-2 text-sm text-slate-500">
                    {membership.schoolSlug ? `Acceso del colegio: /${membership.schoolSlug}` : 'Acceso activo para este colegio'}
                  </p>
                  <p className="mt-4 text-sm font-medium text-slate-600">
                    {isSelected ? 'Acceso seleccionado' : 'Toca para elegir este acceso'}
                  </p>
                </button>
              );
            })}
          </div>

          {error ? <p className="mt-5 text-sm font-medium text-rose-600">{error}</p> : null}

          <div className="mt-8 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Acceso seleccionado</p>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedMembership
                    ? `${getRoleLabel(selectedMembership.role)} · ${selectedMembership.schoolName ?? 'Colegio sin nombre'}`
                    : 'Selecciona una tarjeta para continuar'}
                </p>
              </div>
              <Button className="w-full md:w-auto" type="button" onClick={() => void handleContinue()} disabled={isSubmitting}>
                {isSubmitting ? 'Preparando acceso...' : 'Continuar'}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
