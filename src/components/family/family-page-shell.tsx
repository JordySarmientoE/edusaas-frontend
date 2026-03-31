import type { PropsWithChildren, ReactNode } from 'react';
import { AppShell } from '../layout/app-shell';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { PageHeader } from '../ui/page-header';
import { Select } from '../ui/select';
import type { AcademicCycle, LinkedStudent, SchoolClass } from '../../types/domain';

interface FamilyPageShellProps extends PropsWithChildren {
  title: string;
  description: string;
  childrenOptions?: LinkedStudent[];
  selectedChildId?: string;
  onChangeChild?: (childId: string) => void;
  cycleOptions?: AcademicCycle[];
  selectedCycleId?: string;
  onChangeCycle?: (cycleId: string) => void;
  classList?: SchoolClass[];
  selectedClassId?: string;
  selectedClass?: SchoolClass | null;
  onChangeClass?: (classId: string) => void;
  onReload?: () => void | Promise<void>;
  actions?: ReactNode;
}

export function FamilyPageShell({
  title,
  description,
  childrenOptions = [],
  selectedChildId = '',
  onChangeChild,
  cycleOptions = [],
  selectedCycleId = '',
  onChangeCycle,
  classList = [],
  selectedClassId = '',
  selectedClass,
  onChangeClass,
  onReload,
  actions,
  children
}: FamilyPageShellProps) {
  const selectedChild = childrenOptions.find((item) => item.id === selectedChildId) ?? null;

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title={title} description={description}>
          {actions}
        </PageHeader>

        <Card className="space-y-4 p-5">
          {onChangeChild ? (
            <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)] md:items-end">
              <label className="space-y-2 text-sm text-slate-600">
                <span className="font-medium text-ink">Hijo</span>
                <Select value={selectedChildId} onChange={(event) => onChangeChild(event.target.value)}>
                  <option value="">Todos los hijos</option>
                  {childrenOptions.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.firstName} {item.lastName}
                    </option>
                  ))}
                </Select>
              </label>

              <div className="rounded-[24px] border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                {selectedChild ? (
                  <>
                    Hijo activo: <span className="font-semibold text-ink">{selectedChild.firstName} {selectedChild.lastName}</span>
                  </>
                ) : (
                  'Mostrando la información consolidada de todos los hijos vinculados.'
                )}
              </div>
            </div>
          ) : null}

          {onChangeCycle ? (
            <div className="grid gap-4 md:grid-cols-[320px_minmax(0,1fr)] md:items-end">
              <label className="space-y-2 text-sm text-slate-600">
                <span className="font-medium text-ink">Ciclo</span>
                <Select value={selectedCycleId} onChange={(event) => onChangeCycle(event.target.value)}>
                  <option value="">Todos los ciclos</option>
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
                  : 'Mostrando información de todos los ciclos disponibles.'}
              </div>
            </div>
          ) : null}

          {onChangeClass ? (
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
              <Select value={selectedClassId} onChange={(event) => onChangeClass(event.target.value)}>
                <option value="">Todos los cursos</option>
                {classList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.displayName || item.name}
                  </option>
                ))}
              </Select>
              {onReload ? (
                <Button variant="secondary" onClick={() => void onReload()}>
                  Recargar
                </Button>
              ) : null}
              <div className={`${onReload ? 'md:col-span-2' : ''} rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600`}>
                {selectedClass ? (
                  <>
                    Curso activo: <span className="font-semibold text-ink">{selectedClass.displayName || selectedClass.name}</span>
                  </>
                ) : (
                  'Mostrando todos los cursos para el contexto seleccionado.'
                )}
              </div>
            </div>
          ) : null}
        </Card>

        {children}
      </div>
    </AppShell>
  );
}
