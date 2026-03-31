import axios from 'axios';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  closeAcademicCycle,
  createAcademicCycle,
  deleteAcademicCycle,
  getAcademicCycles,
  reopenAcademicCycle,
  updateAcademicCycle
} from '../api/academic.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import type { AcademicCycle } from '../types/domain';

const PAGE_SIZE = 8;

function formatCycleDates(cycle: AcademicCycle) {
  if (!cycle.startDate && !cycle.endDate) {
    return 'Fechas por definir';
  }

  const start = cycle.startDate ? new Date(cycle.startDate).toLocaleDateString('es-PE') : 'Sin inicio';
  const end = cycle.endDate ? new Date(cycle.endDate).toLocaleDateString('es-PE') : 'Sin cierre';
  return `${start} - ${end}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) {
      return message[0] ?? fallback;
    }
    if (typeof message === 'string') {
      return message;
    }
  }

  return fallback;
}

export function SchoolAdminCyclesPage() {
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [cycleForm, setCycleForm] = useState({
    year: String(new Date().getFullYear()),
    term: '',
    startDate: '',
    endDate: ''
  });
  const [editingCycleId, setEditingCycleId] = useState('');

  async function loadCycles() {
    const result = await getAcademicCycles();
    setCycles(result);
  }

  useEffect(() => {
    void loadCycles();
  }, []);

  const total = cycles.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const paginatedCycles = useMemo(() => cycles.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [cycles, page]);

  async function handleCreateCycle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const year = Number(cycleForm.year);
    if (!Number.isFinite(year) || year < 2000) {
      setError('Ingresa un año válido para el ciclo.');
      return;
    }

    const name = cycleForm.term.trim() ? `${year}-${cycleForm.term.trim()}` : String(year);

    try {
      await createAcademicCycle({
        name,
        year,
        term: cycleForm.term.trim() || undefined,
        startDate: cycleForm.startDate || undefined,
        endDate: cycleForm.endDate || undefined
      });
    } catch (nextError) {
      setError(getErrorMessage(nextError, 'No se pudo crear el ciclo.'));
      return;
    }

    setCycleForm({
      year: String(new Date().getFullYear()),
      term: '',
      startDate: '',
      endDate: ''
    });
    setIsCreateOpen(false);
    await loadCycles();
    setPage(1);
  }

  async function handleEditCycle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    const year = Number(cycleForm.year);
    if (!Number.isFinite(year) || year < 2000) {
      setError('Ingresa un año válido para el ciclo.');
      return;
    }

    const name = cycleForm.term.trim() ? `${year}-${cycleForm.term.trim()}` : String(year);

    try {
      await updateAcademicCycle(editingCycleId, {
        name,
        year,
        term: cycleForm.term.trim() || undefined,
        startDate: cycleForm.startDate || undefined,
        endDate: cycleForm.endDate || undefined
      });
    } catch (nextError) {
      setError(getErrorMessage(nextError, 'No se pudo actualizar el ciclo.'));
      return;
    }

    setIsEditOpen(false);
    setEditingCycleId('');
    await loadCycles();
  }

  async function handleCloseCycle(id: string) {
    setActionError('');
    try {
      await closeAcademicCycle(id);
      await loadCycles();
    } catch (nextError) {
      setActionError(getErrorMessage(nextError, 'No se pudo cerrar el ciclo.'));
    }
  }

  async function handleReopenCycle(id: string) {
    setActionError('');
    try {
      await reopenAcademicCycle(id);
      await loadCycles();
    } catch (nextError) {
      setActionError(getErrorMessage(nextError, 'No se pudo reabrir el ciclo.'));
    }
  }

  async function handleDeleteCycle(id: string) {
    setActionError('');
    try {
      await deleteAcademicCycle(id);
      await loadCycles();
      setPage(1);
    } catch (nextError) {
      setActionError(getErrorMessage(nextError, 'No se pudo eliminar el ciclo.'));
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Ciclos" description="Administra los periodos escolares del colegio y controla cuáles siguen abiertos.">
          <Button
            onClick={() => {
              setError('');
              setIsCreateOpen(true);
            }}
          >
            Nuevo ciclo
          </Button>
        </PageHeader>

        {actionError ? (
          <Card className="border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-700">
            {actionError}
          </Card>
        ) : null}

        <Card className="space-y-4 p-4">
          <DataTable
            emptyMessage="Todavía no hay ciclos registrados."
            rows={paginatedCycles}
            columns={[
              {
                key: 'cycle',
                header: 'Ciclo',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-slate-500">Año {item.year}{item.term ? ` • Periodo ${item.term}` : ''}</p>
                  </div>
                )
              },
              {
                key: 'dates',
                header: 'Fechas',
                render: (item) => formatCycleDates(item)
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => (
                  <Badge variant={item.isClosed ? 'warning' : 'success'}>
                    {item.isClosed ? 'Cerrado' : 'Abierto'}
                  </Badge>
                )
              },
              {
                key: 'actions',
                header: 'Acciones',
                render: (item) => (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setError('');
                        setEditingCycleId(item.id);
                        setCycleForm({
                          year: String(item.year),
                          term: item.term ?? '',
                          startDate: item.startDate ? item.startDate.slice(0, 10) : '',
                          endDate: item.endDate ? item.endDate.slice(0, 10) : ''
                        });
                        setIsEditOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    {item.isClosed ? (
                      <Button variant="secondary" onClick={() => void handleReopenCycle(item.id)}>
                        Reabrir
                      </Button>
                    ) : (
                      <Button variant="secondary" onClick={() => void handleCloseCycle(item.id)}>
                        Cerrar
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => void handleDeleteCycle(item.id)}>
                      Eliminar
                    </Button>
                  </div>
                )
              }
            ]}
          />

          <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Página <span className="font-semibold text-ink">{page}</span> de <span className="font-semibold text-ink">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
                Anterior
              </Button>
              <Button
                variant="secondary"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                Siguiente
              </Button>
            </div>
            <p>
              Total: <span className="font-semibold text-ink">{total}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Nuevo ciclo">
          <form className="space-y-4" onSubmit={(event) => void handleCreateCycle(event)}>
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Año"
                value={cycleForm.year}
                onChange={(event) => setCycleForm((current) => ({ ...current, year: event.target.value }))}
              />
              <Input
                placeholder="Periodo opcional"
                value={cycleForm.term}
                onChange={(event) => setCycleForm((current) => ({ ...current, term: event.target.value }))}
              />
              <Input
                type="date"
                value={cycleForm.startDate}
                onChange={(event) => setCycleForm((current) => ({ ...current, startDate: event.target.value }))}
              />
              <Input
                type="date"
                value={cycleForm.endDate}
                onChange={(event) => setCycleForm((current) => ({ ...current, endDate: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar ciclo</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Editar ciclo">
          <form className="space-y-4" onSubmit={(event) => void handleEditCycle(event)}>
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Año"
                value={cycleForm.year}
                onChange={(event) => setCycleForm((current) => ({ ...current, year: event.target.value }))}
              />
              <Input
                placeholder="Periodo opcional"
                value={cycleForm.term}
                onChange={(event) => setCycleForm((current) => ({ ...current, term: event.target.value }))}
              />
              <Input
                type="date"
                value={cycleForm.startDate}
                onChange={(event) => setCycleForm((current) => ({ ...current, startDate: event.target.value }))}
              />
              <Input
                type="date"
                value={cycleForm.endDate}
                onChange={(event) => setCycleForm((current) => ({ ...current, endDate: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar cambios</Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
