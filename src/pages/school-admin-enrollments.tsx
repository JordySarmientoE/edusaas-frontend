import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AxiosError } from 'axios';
import { getAcademicCycles, getSectionsByCycle } from '../api/academic.api';
import { createEnrollment, getEnrollments, updateEnrollmentStatus } from '../api/enrollments.api';
import { getUsers } from '../api/users.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import type { AcademicCycle, Enrollment, Section } from '../types/domain';

type EnrollmentStatusFilter = 'all' | 'pending' | 'accepted' | 'rejected';

const STATUS_LABELS: Record<'pending' | 'accepted' | 'rejected', string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  rejected: 'Rechazada'
};

const LEVEL_LABELS = {
  initial: 'Inicial',
  primary: 'Primaria',
  secondary: 'Secundaria'
} as const;

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message;
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === 'string') {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function getStatusVariant(status: 'pending' | 'accepted' | 'rejected'): 'default' | 'success' | 'warning' {
  if (status === 'accepted') {
    return 'success';
  }

  if (status === 'rejected') {
    return 'warning';
  }

  return 'default';
}

export function SchoolAdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<EnrollmentStatusFilter>('all');
  const [cycleFilter, setCycleFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [enrollmentForm, setEnrollmentForm] = useState({
    cycleId: '',
    sectionId: '',
    email: ''
  });

  async function loadSections(cycleId: string) {
    if (!cycleId) {
      setSections([]);
      return;
    }

    const result = await getSectionsByCycle(cycleId);
    setSections(result.filter((item) => item.isActive));
  }

  async function loadData(nextPage = page, overrides?: { search?: string; status?: EnrollmentStatusFilter; cycleId?: string; sectionId?: string }) {
    const appliedSearch = overrides?.search ?? search;
    const appliedStatus = overrides?.status ?? statusFilter;
    const appliedCycle = overrides?.cycleId ?? cycleFilter;
    const appliedSection = overrides?.sectionId ?? sectionFilter;

    const [enrollmentsResult, cyclesResult] = await Promise.all([
      getEnrollments({
        page: nextPage,
        search: appliedSearch || undefined,
        status: appliedStatus === 'all' ? undefined : appliedStatus,
        cycleId: appliedCycle || undefined,
        sectionId: appliedSection || undefined
      }),
      getAcademicCycles()
    ]);

    setEnrollments(enrollmentsResult.data);
    setTotal(enrollmentsResult.total);
    setTotalPages(enrollmentsResult.totalPages);
    setPage(enrollmentsResult.page);
    setCycles(cyclesResult);
  }

  useEffect(() => {
    void loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!cycleFilter) {
      setSectionFilter('');
      setSections([]);
      return;
    }

    void loadSections(cycleFilter).then(() => {
      setSectionFilter((current) => current);
    });
  }, [cycleFilter]);

  useEffect(() => {
    if (!isCreateOpen) {
      return;
    }

    if (!enrollmentForm.cycleId) {
      setSections([]);
      setEnrollmentForm((current) => ({ ...current, sectionId: '' }));
      return;
    }

    void loadSections(enrollmentForm.cycleId);
  }, [enrollmentForm.cycleId, isCreateOpen]);

  const availableSections = useMemo(
    () => sections.filter((section) => section.cycleId === enrollmentForm.cycleId),
    [enrollmentForm.cycleId, sections]
  );

  async function validateStudentEmail(email: string) {
    if (!email.trim()) {
      setValidationMessage('Ingresa el correo del estudiante.');
      return false;
    }

    setIsCheckingEmail(true);
    try {
      const result = await getUsers({
        role: 'student',
        status: 'active',
        search: email.trim(),
        limit: 10
      });

      const exactMatch = result.data.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());

      if (!exactMatch) {
        setValidationMessage('El correo debe pertenecer a un estudiante con acceso activo en este colegio.');
        return false;
      }

      setValidationMessage(`Alumno encontrado: ${exactMatch.firstName} ${exactMatch.lastName}.`);
      return true;
    } catch (validationError) {
      setValidationMessage(getErrorMessage(validationError, 'No se pudo validar el correo del estudiante.'));
      return false;
    } finally {
      setIsCheckingEmail(false);
    }
  }

  async function handleCreateEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccessMessage(null);

    const emailValid = await validateStudentEmail(enrollmentForm.email);
    if (!emailValid) {
      return;
    }

    setIsSubmitting(true);
    try {
      await createEnrollment(enrollmentForm);
      setSuccessMessage('Matrícula registrada correctamente.');
      setEnrollmentForm((current) => ({ cycleId: current.cycleId, sectionId: '', email: '' }));
      setValidationMessage(null);
      setIsCreateOpen(false);
      await loadData(1);
    } catch (submitError) {
      setError(getErrorMessage(submitError, 'No se pudo registrar la matrícula.'));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: 'accepted' | 'rejected') {
    setActionError(null);
    setSuccessMessage(null);

    try {
      await updateEnrollmentStatus(id, status);
      setSuccessMessage(`Matrícula ${status === 'accepted' ? 'aceptada' : 'rechazada'} correctamente.`);
      await loadData(page);
    } catch (statusError) {
      setActionError(getErrorMessage(statusError, 'No se pudo actualizar el estado de la matrícula.'));
    }
  }

  async function applyFilters() {
    setActionError(null);
    setSuccessMessage(null);
    await loadData(1, {
      search: searchInput.trim(),
      status: statusFilter,
      cycleId: cycleFilter,
      sectionId: sectionFilter
    });
    setSearch(searchInput.trim());
  }

  async function resetFilters() {
    setSearch('');
    setSearchInput('');
    setStatusFilter('all');
    setCycleFilter('');
    setSectionFilter('');
    setSections([]);
    setActionError(null);
    setSuccessMessage(null);
    await loadData(1, {
      search: '',
      status: 'all',
      cycleId: '',
      sectionId: ''
    });
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Matrículas"
          description="Registra matrículas por correo, ciclo y sección, y controla su estado en una sola vista."
        >
          <Button onClick={() => setIsCreateOpen(true)}>Nueva matrícula</Button>
        </PageHeader>

        {successMessage ? (
          <Card className="border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-700">{successMessage}</Card>
        ) : null}

        {actionError ? (
          <Card className="border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-700">{actionError}</Card>
        ) : null}

        <Card className="space-y-4 p-5">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
            <div className="min-w-0">
              <Input
                placeholder="Nombre o correo del estudiante"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button className="shrink-0" variant="ghost" onClick={() => void resetFilters()}>
                Limpiar
              </Button>

              <Button className="shrink-0" variant="secondary" onClick={() => void applyFilters()}>
                Buscar
              </Button>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Estado</span>
              <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as EnrollmentStatusFilter)}>
                <option value="all">Todos</option>
                <option value="pending">Pendientes</option>
                <option value="accepted">Aceptadas</option>
                <option value="rejected">Rechazadas</option>
              </Select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Ciclo</span>
              <Select
                value={cycleFilter}
                onChange={(event) => {
                  const nextCycleId = event.target.value;
                  setCycleFilter(nextCycleId);
                  setSectionFilter('');
                }}
              >
                <option value="">Todos</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Sección</span>
              <Select value={sectionFilter} onChange={(event) => setSectionFilter(event.target.value)} disabled={!cycleFilter}>
                <option value="">{cycleFilter ? 'Todas' : 'Selecciona ciclo'}</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.grade?.name ? `${section.grade.name} - ${section.name}` : section.name}
                  </option>
                ))}
              </Select>
            </label>
          </div>
        </Card>

        <Card className="space-y-4 p-4">
          <DataTable
            emptyMessage="No hay matrículas registradas todavía."
            rows={enrollments}
            columns={[
              {
                key: 'student',
                header: 'Alumno',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-ink">{`${item.firstName} ${item.lastName}`}</p>
                    <p className="text-sm text-slate-500">{item.email}</p>
                  </div>
                )
              },
              {
                key: 'cycle',
                header: 'Ciclo',
                render: (item) => item.cycle?.name ?? 'Sin ciclo'
              },
              {
                key: 'section',
                header: 'Sección',
                render: (item) =>
                  item.section ? (
                    <div>
                      <p className="font-medium text-ink">{item.section.grade?.name ? `${item.section.grade.name} - ${item.section.name}` : item.section.name}</p>
                      <p className="text-sm text-slate-500">
                        {item.section.grade?.level ? LEVEL_LABELS[item.section.grade.level] : 'Sin nivel'}
                      </p>
                    </div>
                  ) : (
                    <span className="text-sm text-slate-400">Sin sección</span>
                  )
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => <Badge variant={getStatusVariant(item.status)}>{STATUS_LABELS[item.status]}</Badge>
              },
              {
                key: 'actions',
                header: 'Acciones',
                render: (item) =>
                  item.status === 'pending' ? (
                    <div className="flex flex-wrap gap-2">
                      <Button variant="secondary" onClick={() => void handleStatusChange(item.id, 'accepted')}>
                        Aceptar
                      </Button>
                      <Button variant="ghost" onClick={() => void handleStatusChange(item.id, 'rejected')}>
                        Rechazar
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Procesada</span>
                  )
              }
            ]}
          />
          <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Página <span className="font-semibold text-ink">{page}</span> de <span className="font-semibold text-ink">{Math.max(totalPages, 1)}</span>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => void loadData(page - 1)}>
                Anterior
              </Button>
              <Button variant="secondary" disabled={page >= totalPages} onClick={() => void loadData(page + 1)}>
                Siguiente
              </Button>
            </div>
            <p>
              Total: <span className="font-semibold text-ink">{total}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Registrar matrícula">
          <form className="space-y-4" onSubmit={(event) => void handleCreateEnrollment(event)}>
            {error ? <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

            <div className="grid gap-3 md:grid-cols-2">
              <Select
                value={enrollmentForm.cycleId}
                onChange={(event) =>
                  setEnrollmentForm((current) => ({
                    ...current,
                    cycleId: event.target.value,
                    sectionId: ''
                  }))
                }
              >
                <option value="">Selecciona ciclo</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </Select>

              <Select
                value={enrollmentForm.sectionId}
                onChange={(event) => setEnrollmentForm((current) => ({ ...current, sectionId: event.target.value }))}
                disabled={!enrollmentForm.cycleId}
              >
                <option value="">{enrollmentForm.cycleId ? 'Selecciona sección' : 'Elige primero un ciclo'}</option>
                {availableSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.grade?.name ? `${section.grade.name} - ${section.name}` : section.name}
                  </option>
                ))}
              </Select>
            </div>

            <Input
              type="email"
              placeholder="Correo del estudiante"
              value={enrollmentForm.email}
              onBlur={() => void validateStudentEmail(enrollmentForm.email)}
              onChange={(event) => {
                setEnrollmentForm((current) => ({ ...current, email: event.target.value }));
                setValidationMessage(null);
              }}
            />

            <p className="text-sm text-slate-500">
              Solo puedes registrar estudiantes con acceso <span className="font-semibold text-ink">activo</span> en este colegio.
            </p>

            {validationMessage ? (
              <div
                className={`rounded-2xl px-4 py-3 text-sm ${
                  validationMessage.startsWith('Alumno encontrado')
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border border-amber-200 bg-amber-50 text-amber-700'
                }`}
              >
                {validationMessage}
              </div>
            ) : null}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting || isCheckingEmail}>
                {isSubmitting ? 'Registrando...' : 'Registrar matrícula'}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
