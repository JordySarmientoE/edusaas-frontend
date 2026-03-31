import { AppShell } from '../components/layout/app-shell';
import { Card } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { PageHeader } from '../components/ui/page-header';

interface RoleWorkspacePageProps {
  title: string;
  description: string;
  checkpoint: string;
}

export function RoleWorkspacePage({ title, description, checkpoint }: RoleWorkspacePageProps) {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title={title} description={description} />

        <Card>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-brand-primary">
            UNIT-10
          </p>
          <h2 className="mt-3 text-2xl font-semibold text-ink">Core listo para conectar vistas reales</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">{checkpoint}</p>
        </Card>

        <EmptyState
          title="Las vistas funcionales aterrizan en UNIT-11"
          description="Aquí ya quedó el espacio preparado para conectar los módulos del backend sin rehacer el shell."
        />
      </div>
    </AppShell>
  );
}
