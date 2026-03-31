import { useEffect, useState } from 'react';
import { getAcademicCycles } from '../api/academic.api';
import { getAuditLogs } from '../api/audit.api';
import { getClasses } from '../api/classes.api';
import { getClassGradeConfig, reopenClassGrades } from '../api/grades.api';
import { exportGradesControlPdf, exportReport, getAttendanceKpi, getDisciplineKpi, getGradesKpi, getPendingTasksKpi } from '../api/reports.api';
import { getUsers } from '../api/users.api';
import { AppShell } from '../components/layout/app-shell';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import { downloadBase64File } from '../lib/download';
import type {
  AcademicCycle,
  AuditLogEntry,
  ReportAttendanceKpi,
  ReportDisciplineKpi,
  ReportGradesKpi,
  ReportPendingTasksKpi,
  SchoolClass
} from '../types/domain';

export function ReportsPage() {
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [exportFrom, setExportFrom] = useState('');
  const [exportTo, setExportTo] = useState('');
  const [attendanceKpi, setAttendanceKpi] = useState<ReportAttendanceKpi | null>(null);
  const [gradesKpi, setGradesKpi] = useState<ReportGradesKpi | null>(null);
  const [disciplineKpi, setDisciplineKpi] = useState<ReportDisciplineKpi | null>(null);
  const [tasksKpi, setTasksKpi] = useState<ReportPendingTasksKpi | null>(null);
  const [auditPage, setAuditPage] = useState(1);
  const [auditAction, setAuditAction] = useState('');
  const [auditEntityType, setAuditEntityType] = useState('');
  const [auditUserId, setAuditUserId] = useState('');
  const [auditResult, setAuditResult] = useState<{
    data: AuditLogEntry[];
    total: number;
    page: number;
    totalPages: number;
  } | null>(null);
  const [auditUsers, setAuditUsers] = useState<Record<string, string>>({});
  const [schoolUsers, setSchoolUsers] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedClassClosed, setSelectedClassClosed] = useState(false);
  const [reportsMessage, setReportsMessage] = useState('');
  const [reportsError, setReportsError] = useState('');

  useEffect(() => {
    void getAcademicCycles().then((result) => {
      setCycles(result);
      if (result[0]) {
        setSelectedCycleId(result[0].id);
      }
    });
    void getUsers({ limit: 100 }).then((result) => {
      const nextUsers = result.data.reduce<Record<string, string>>((accumulator, item) => {
        const fullName = `${item.firstName} ${item.lastName}`.trim();
        accumulator[item.userId] = fullName || item.email;
        return accumulator;
      }, {});
      setAuditUsers(nextUsers);
      setSchoolUsers(
        result.data.map((item) => ({
          id: item.userId,
          label: `${item.firstName} ${item.lastName}`.trim() || item.email
        }))
      );
    });
    void getPendingTasksKpi().then(setTasksKpi);
  }, []);

  useEffect(() => {
    if (!selectedCycleId) {
      return;
    }

    void getClasses({ cycleId: selectedCycleId, limit: 100 }).then((result) => {
      setClasses(result.data);
      setSelectedClassId((current) => (current && result.data.some((item) => item.id === current) ? current : result.data[0]?.id ?? ''));
    });

    void Promise.all([
      getAttendanceKpi(selectedCycleId),
      getGradesKpi(selectedCycleId),
      getDisciplineKpi(selectedCycleId)
    ]).then(([attendance, grades, discipline]) => {
      setAttendanceKpi(attendance);
      setGradesKpi(grades);
      setDisciplineKpi(discipline);
    });
  }, [selectedCycleId]);

  useEffect(() => {
    if (!selectedClassId) {
      setSelectedClassClosed(false);
      return;
    }

    void getClassGradeConfig(selectedClassId)
      .then((config) => setSelectedClassClosed(config.isClosed))
      .catch(() => setSelectedClassClosed(false));
  }, [selectedClassId]);

  useEffect(() => {
    void getAuditLogs({
      page: auditPage,
      limit: 8,
      action: auditAction || undefined,
      entityType: auditEntityType || undefined,
      userId: auditUserId || undefined
    }).then((result) =>
      setAuditResult({
        data: result.data,
        total: result.total,
        page: result.page,
        totalPages: result.totalPages
      })
    );
  }, [auditAction, auditEntityType, auditPage, auditUserId]);

  async function handleExport(entity: Parameters<typeof exportReport>[0]) {
    const result = await exportReport(entity, {
      entity,
      cycleId: selectedCycleId || undefined,
      from: exportFrom || undefined,
      to: exportTo || undefined
    });
    downloadBase64File(
      result.contentBase64,
      `${entity}.xlsx`,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
  }

  async function handleExportGradesControlPdf() {
    if (!selectedClassId) {
      return;
    }

    const result = await exportGradesControlPdf({
      classId: selectedClassId,
      cycleId: selectedCycleId || undefined
    });

    const selectedClass = classes.find((item) => item.id === selectedClassId);
    const filename = `control-notas-${selectedClass?.displayName || selectedClass?.name || 'clase'}.pdf`
      .toLowerCase()
      .replace(/\s+/g, '-');

    downloadBase64File(result.contentBase64, filename, 'application/pdf');
  }

  async function handleReopenClassGrades() {
    if (!selectedClassId) {
      return;
    }

    setReportsMessage('');
    setReportsError('');

    try {
      await reopenClassGrades(selectedClassId);
      setSelectedClassClosed(false);
      setReportsMessage('El curso fue reabierto y ya se pueden realizar ajustes nuevamente.');
    } catch {
      setReportsError('No se pudo reabrir el curso seleccionado.');
    }
  }

  function formatAuditDate(value: string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString('es-PE', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
  }

  function getAuditPath(item: AuditLogEntry) {
    return typeof item.metadata.path === 'string' ? item.metadata.path : '';
  }

  function getAuditMethod(item: AuditLogEntry) {
    if (typeof item.metadata.method === 'string') {
      return item.metadata.method.toUpperCase();
    }

    const [method] = item.action.split(' ');
    return method?.toUpperCase() ?? '';
  }

  function getAuditActionLabel(item: AuditLogEntry) {
    const path = getAuditPath(item);
    const method = getAuditMethod(item);

    if (path === '/api/reports/export/excel') {
      return 'Reporte exportado en Excel';
    }

    if (path === '/api/auth/logout') {
      return 'Cierre de sesión';
    }

    if (path === '/api/notifications/read-all') {
      return 'Notificaciones marcadas como leídas';
    }

    if (path.includes('/announcements/comments/')) {
      if (method === 'PATCH') {
        return 'Comentario editado';
      }
      if (method === 'DELETE') {
        return 'Comentario eliminado';
      }
    }

    if (path.includes('/announcements/') && path.endsWith('/comments')) {
      return 'Comentario agregado';
    }

    if (path === '/api/announcements' || path.includes('/api/announcements/')) {
      if (method === 'POST') {
        return 'Aviso publicado';
      }
      if (method === 'PATCH') {
        return 'Aviso actualizado';
      }
      if (method === 'DELETE') {
        return 'Aviso eliminado';
      }
    }

    if (path.endsWith('/gradebook')) {
      return 'Calificaciones guardadas';
    }

    if (path === '/api/tasks' || path.includes('/api/tasks/')) {
      if (method === 'POST') {
        return 'Actividad creada';
      }
      if (method === 'PATCH') {
        return 'Actividad actualizada';
      }
      if (method === 'DELETE') {
        return 'Actividad eliminada';
      }
    }

    if (path === '/api/incidents' || path.includes('/api/incidents/')) {
      if (method === 'POST') {
        return 'Incidente registrado';
      }
      if (method === 'PATCH') {
        return 'Incidente actualizado';
      }
      if (method === 'DELETE') {
        return 'Incidente eliminado';
      }
    }

    return 'Movimiento registrado';
  }

  function getAuditEntityLabel(item: AuditLogEntry) {
    const path = getAuditPath(item);
    const entityType = item.entityType;

    if (path.includes('/announcements')) {
      return 'Avisos';
    }

    if (path.includes('/tasks')) {
      return 'Actividades';
    }

    if (path.includes('/incidents')) {
      return 'Disciplina';
    }

    if (path.includes('/notifications')) {
      return 'Notificaciones';
    }

    if (path.includes('/reports')) {
      return 'Reportes';
    }

    if (path.includes('/auth')) {
      return 'Sesión';
    }

    switch (entityType) {
      case 'announcements':
        return 'Avisos';
      case 'tasks':
        return 'Actividades';
      case 'incidents':
        return 'Disciplina';
      case 'grades':
        return 'Notas';
      case 'attendance':
        return 'Asistencia';
      case 'api':
        return 'Sistema';
      default:
        return entityType || 'Sistema';
    }
  }

  function getAuditReferenceLabel(item: AuditLogEntry) {
    if (item.userId && auditUsers[item.userId]) {
      return auditUsers[item.userId];
    }

    if (item.userId) {
      return 'Usuario del colegio';
    }

    return 'Sistema';
  }

  function getAuditSummary(item: AuditLogEntry) {
    const path = typeof item.metadata.path === 'string' ? item.metadata.path : '';
    const actor = getAuditReferenceLabel(item);

    if (path === '/api/reports/export/excel') {
      return `${actor} generó una exportación en Excel desde reportes.`;
    }

    if (path === '/api/auth/logout') {
      return `${actor} cerró una sesión activa.`;
    }

    if (path === '/api/notifications/read-all') {
      return `${actor} marcó todas las notificaciones como leídas.`;
    }

    if (path.includes('/announcements/comments/')) {
      return `${actor} actualizó o eliminó un comentario dentro de un aviso.`;
    }

    if (path.includes('/announcements/') && path.endsWith('/comments')) {
      return `${actor} agregó un comentario a un aviso.`;
    }

    if (path.includes('/announcements/')) {
      return `${actor} realizó un cambio relacionado con avisos.`;
    }

    if (path.includes('/tasks/') && path.endsWith('/gradebook')) {
      return `${actor} guardó calificaciones de una actividad.`;
    }

    if (path === '/api/tasks' || path.includes('/api/tasks/')) {
      return `${actor} realizó un cambio relacionado con actividades.`;
    }

    if (path.includes('/incidents/')) {
      return `${actor} realizó un cambio relacionado con disciplina.`;
    }

    return `${actor} realizó una acción registrada en el sistema.`;
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Reportes del colegio"
          description="Consulta indicadores del ciclo activo y exporta la información principal en Excel."
        />

        <Card className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Ciclo academico</p>
            <h2 className="mt-3 text-2xl font-semibold text-ink">Selecciona el periodo a revisar</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              Los indicadores y exportaciones se actualizaran segun el ciclo elegido.
            </p>
          </div>
          <div className="max-w-md">
            <Select value={selectedCycleId} onChange={(event) => setSelectedCycleId(event.target.value)}>
              <option value="">Selecciona ciclo</option>
              {cycles.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </option>
              ))}
            </Select>
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-ink">Control de notas en PDF</h3>
            <p className="mt-1 text-sm text-slate-500">
              Genera un PDF institucional por clase con logo, datos del colegio, ponderaciones y estado final de cada estudiante.
            </p>
          </div>
          {reportsMessage ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {reportsMessage}
            </div>
          ) : null}
          {reportsError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {reportsError}
            </div>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <div className="max-w-xl space-y-2">
              <label className="text-sm font-medium text-slate-700">Clase</label>
              <Select value={selectedClassId} onChange={(event) => setSelectedClassId(event.target.value)} disabled={!selectedCycleId}>
                <option value="">Selecciona clase</option>
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.displayName || schoolClass.name}
                  </option>
                ))}
              </Select>
            </div>
            <Button onClick={() => void handleExportGradesControlPdf()} disabled={!selectedClassId}>
              Descargar control PDF
            </Button>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            <span>
              Estado del curso: <span className="font-semibold text-ink">{selectedClassClosed ? 'Cerrado' : 'Abierto'}</span>
            </span>
            <Button variant="secondary" onClick={() => void handleReopenClassGrades()} disabled={!selectedClassId || !selectedClassClosed}>
              Reabrir curso
            </Button>
          </div>
        </Card>

        <div className="grid gap-4 lg:grid-cols-4">
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Asistencia general</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{attendanceKpi?.attendancePercentage ?? 0}%</p>
          </Card>
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Promedio academico</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{gradesKpi?.overallAverage ?? 0}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tareas pendientes</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{tasksKpi?.totalPendingTasks ?? 0}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Incidentes</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{disciplineKpi?.totalIncidents ?? 0}</p>
          </Card>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-ink">Promedios por grado</h3>
              <p className="text-sm text-slate-500">Resumen del rendimiento consolidado del ciclo seleccionado.</p>
            </div>
            <DataTable
              emptyMessage="Todavia no hay promedios registrados para este ciclo."
              rows={gradesKpi?.averagesByGrade ?? []}
              columns={[
                { key: 'gradeName', header: 'Grado', render: (item) => item.gradeName },
                { key: 'average', header: 'Promedio', render: (item) => item.average }
              ]}
            />
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-lg font-semibold text-ink">Tareas pendientes por clase</h3>
              <p className="text-sm text-slate-500">Ayuda a identificar secciones con mayor carga pendiente.</p>
            </div>
            <DataTable
              emptyMessage="No hay tareas pendientes por clase en este momento."
              rows={tasksKpi?.pendingByClass ?? []}
              columns={[
                { key: 'className', header: 'Clase', render: (item) => item.className },
                { key: 'total', header: 'Pendientes', render: (item) => item.total }
              ]}
            />
          </div>
        </div>

        <Card className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-ink">Exportaciones en Excel</h3>
            <p className="mt-1 text-sm text-slate-500">
              Descarga los listados principales del colegio en formato Excel para revision o envio.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Ciclo</span>
              <Select value={selectedCycleId} onChange={(event) => setSelectedCycleId(event.target.value)}>
                <option value="">Todos los ciclos</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Desde</span>
              <input
                type="date"
                value={exportFrom}
                onChange={(event) => setExportFrom(event.target.value)}
                className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-4 text-base text-ink outline-none transition focus:border-brand"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Hasta</span>
              <input
                type="date"
                value={exportTo}
                onChange={(event) => setExportTo(event.target.value)}
                className="h-14 w-full rounded-2xl border border-slate-200 bg-white px-4 text-base text-ink outline-none transition focus:border-brand"
              />
            </label>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => void handleExport('users')}>Usuarios</Button>
            <Button variant="secondary" onClick={() => void handleExport('classes')}>Clases</Button>
            <Button variant="secondary" onClick={() => void handleExport('enrollments')}>Matriculas</Button>
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-ink">Auditoría reciente</h3>
            <p className="mt-1 text-sm text-slate-500">
              Consulta cambios recientes del sistema para tener trazabilidad básica de las acciones importantes.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Acción</span>
              <Select
                value={auditAction}
                onChange={(event) => {
                  setAuditAction(event.target.value);
                  setAuditPage(1);
                }}
              >
                <option value="">Todas</option>
                <option value="POST /api/announcements">Aviso publicado</option>
                <option value="PATCH /api/announcements/:id">Aviso actualizado</option>
                <option value="DELETE /api/announcements/:id">Aviso eliminado</option>
                <option value="POST /api/announcements/:id/comments">Comentario agregado en aviso</option>
                <option value="PATCH /api/announcements/comments/:commentId">Comentario editado</option>
                <option value="DELETE /api/announcements/comments/:commentId">Comentario eliminado</option>
                <option value="POST /api/tasks">Actividad creada</option>
                <option value="PATCH /api/tasks/:id">Actividad actualizada</option>
                <option value="DELETE /api/tasks/:id">Actividad eliminada</option>
                <option value="POST /api/tasks/:id/gradebook">Calificaciones guardadas</option>
                <option value="POST /api/incidents">Incidente registrado</option>
                <option value="PATCH /api/incidents/:id">Incidente actualizado</option>
                <option value="DELETE /api/incidents/:id">Incidente eliminado</option>
                <option value="POST /api/reports/export/excel">Reporte exportado en Excel</option>
                <option value="PATCH /api/notifications/read-all">Notificaciones marcadas como leídas</option>
                <option value="POST /api/auth/logout">Cierre de sesión</option>
              </Select>
            </label>

            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Entidad</span>
              <Select
                value={auditEntityType}
                onChange={(event) => {
                  setAuditEntityType(event.target.value);
                  setAuditPage(1);
                }}
              >
                <option value="">Todas</option>
                <option value="announcements">Avisos</option>
                <option value="tasks">Actividades</option>
                <option value="incidents">Disciplina</option>
                <option value="grades">Notas</option>
                <option value="attendance">Asistencia</option>
              </Select>
            </label>

            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Usuario</span>
              <Select
                value={auditUserId}
                onChange={(event) => {
                  setAuditUserId(event.target.value);
                  setAuditPage(1);
                }}
              >
                <option value="">Todos los usuarios</option>
                {schoolUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.label}
                  </option>
                ))}
              </Select>
            </label>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Total de registros: <span className="font-semibold text-ink">{auditResult?.total ?? 0}</span>
            </div>
          </div>

          <DataTable
            emptyMessage="No hay registros de auditoría para los filtros seleccionados."
            rows={auditResult?.data ?? []}
            columns={[
              { key: 'createdAt', header: 'Fecha', render: (item) => formatAuditDate(item.createdAt) },
              { key: 'action', header: 'Movimiento', render: (item) => getAuditActionLabel(item) },
              { key: 'entityType', header: 'Módulo', render: (item) => getAuditEntityLabel(item) },
              {
                key: 'entityId',
                header: 'Referencia',
                render: (item) => getAuditReferenceLabel(item)
              },
              {
                key: 'metadata',
                header: 'Resumen',
                render: (item) => (
                  <p className="max-w-md text-sm text-slate-600">{getAuditSummary(item)}</p>
                )
              }
            ]}
          />

          <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Página <span className="font-semibold text-ink">{auditResult?.page ?? 1}</span> de{' '}
              <span className="font-semibold text-ink">{auditResult?.totalPages ?? 1}</span>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={(auditResult?.page ?? 1) <= 1} onClick={() => setAuditPage((current) => Math.max(1, current - 1))}>
                Anterior
              </Button>
              <Button
                variant="secondary"
                disabled={(auditResult?.page ?? 1) >= (auditResult?.totalPages ?? 1)}
                onClick={() => setAuditPage((current) => Math.min(auditResult?.totalPages ?? 1, current + 1))}
              >
                Siguiente
              </Button>
            </div>
            <p>
              Total: <span className="font-semibold text-ink">{auditResult?.total ?? 0}</span>
            </p>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
