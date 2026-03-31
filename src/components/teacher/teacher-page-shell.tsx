import type { PropsWithChildren, ReactNode } from 'react';
import { AppShell } from '../layout/app-shell';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { PageHeader } from '../ui/page-header';
import { Select } from '../ui/select';
import type { AcademicCycle, SchoolClass } from '../../types/domain';

interface TeacherPageShellProps extends PropsWithChildren {
  title: string;
  description: string;
  classList: SchoolClass[];
  cycleOptions?: AcademicCycle[];
  selectedCycleId?: string;
  selectedClassId: string;
  onChangeCycle?: (cycleId: string) => void;
  selectedClass: SchoolClass | null;
  onChangeClass: (classId: string) => void;
  onReload: () => void | Promise<void>;
  actions?: ReactNode;
}

export function TeacherPageShell({
  title,
  description,
  classList,
  cycleOptions = [],
  selectedCycleId = '',
  selectedClassId,
  onChangeCycle,
  selectedClass,
  onChangeClass,
  onReload,
  actions,
  children
}: TeacherPageShellProps) {
  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title={title} description={description}>
          {actions}
        </PageHeader>

        {onChangeCycle ? (
          <Card className="space-y-4 p-5">
            <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)] md:items-end">
              <label className="space-y-2 text-sm text-slate-600">
                <span className="font-medium text-ink">Ciclo</span>
                <Select value={selectedCycleId} onChange={(event) => onChangeCycle(event.target.value)}>
                  <option value="">Selecciona un ciclo</option>
                  {cycleOptions.map((cycle) => (
                    <option key={cycle.id} value={cycle.id}>
                      {cycle.name}
                    </option>
                  ))}
                </Select>
              </label>

              <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {selectedCycleId
                  ? `Ciclo activo: ${cycleOptions.find((cycle) => cycle.id === selectedCycleId)?.name ?? 'Sin ciclo'}`
                  : 'Selecciona un ciclo para listar sus clases.'}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <Select
                value={selectedClassId}
                onChange={(event) => onChangeClass(event.target.value)}
                disabled={!selectedCycleId}
              >
                <option value="">
                  {selectedCycleId ? 'Selecciona una clase' : 'Elige primero un ciclo'}
                </option>
                {classList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.displayName || item.name}
                  </option>
                ))}
              </Select>
              <Button variant="secondary" onClick={() => void onReload()}>
                Recargar
              </Button>
              {selectedClass ? (
                <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  Clase activa: <span className="font-semibold text-ink">{selectedClass.displayName || selectedClass.name}</span>
                </div>
              ) : null}
            </div>
          </Card>
        ) : (
          <Card className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] p-5">
            <Select value={selectedClassId} onChange={(event) => onChangeClass(event.target.value)}>
              <option value="">Selecciona una clase</option>
              {classList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.displayName || item.name}
                </option>
              ))}
            </Select>
            <Button variant="secondary" onClick={() => void onReload()}>
              Recargar
            </Button>
            {selectedClass ? (
              <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                Clase activa: <span className="font-semibold text-ink">{selectedClass.displayName || selectedClass.name}</span>
              </div>
            ) : null}
          </Card>
        )}

        {children}
      </div>
    </AppShell>
  );
}
