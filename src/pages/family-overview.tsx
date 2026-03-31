import { useEffect, useMemo, useState } from 'react';
import { getChildrenAnnouncements } from '../api/announcements.api';
import { getChildrenAttendance } from '../api/attendance.api';
import { getChildrenGrades } from '../api/grades.api';
import { getChildrenTasks } from '../api/tasks.api';
import { FamilyPageShell } from '../components/family/family-page-shell';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useFamilyWorkspace } from '../hooks/useFamilyWorkspace';
import type { AttendanceRecord, ParentAnnouncement, ParentGradeSummary, Task } from '../types/domain';

const dateFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function getAttendanceLabel(status: AttendanceRecord['status']) {
  if (status === 'present') return 'Presente';
  if (status === 'late') return 'Tardanza';
  return 'Ausente';
}

function getAttendanceVariant(status: AttendanceRecord['status']) {
  if (status === 'present') return 'success';
  if (status === 'late') return 'warning';
  return 'default';
}

function computeAverage(grades: ParentGradeSummary[]) {
  if (grades.length === 0) return null;
  return Number((grades.reduce((sum, item) => sum + (item.students[0]?.finalScore ?? 0), 0) / grades.length).toFixed(2));
}

export function FamilyOverviewPage() {
  const workspace = useFamilyWorkspace();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [grades, setGrades] = useState<ParentGradeSummary[]>([]);
  const [announcements, setAnnouncements] = useState<ParentAnnouncement[]>([]);

  useEffect(() => {
    async function load() {
      const [attendanceResult, tasksResult, gradesResult, announcementsResult] = await Promise.all([
        getChildrenAttendance(),
        getChildrenTasks(),
        getChildrenGrades(),
        getChildrenAnnouncements()
      ]);
      setAttendance(attendanceResult);
      setTasks(tasksResult);
      setGrades(gradesResult);
      setAnnouncements(announcementsResult);
    }

    void load();
  }, []);

  const visibleClassIds = useMemo(
    () => new Set((workspace.selectedClassId ? [workspace.selectedClassId] : workspace.filteredClassList.map((item) => item.id))),
    [workspace.filteredClassList, workspace.selectedClassId]
  );

  const filteredAttendance = useMemo(
    () =>
      attendance.filter((item) => {
        if (workspace.selectedChildId && item.studentId !== workspace.selectedChildId) return false;
        if (workspace.selectedClassId || workspace.selectedCycleId || workspace.selectedChildId) {
          return visibleClassIds.has(item.classId);
        }
        return true;
      }),
    [attendance, visibleClassIds, workspace.selectedChildId, workspace.selectedClassId, workspace.selectedCycleId]
  );

  const filteredTasks = useMemo(() => {
    const childClassIds = workspace.selectedChild?.classIds ?? [];
    return tasks.filter((item) => {
      if (workspace.selectedChild && childClassIds.length > 0 && !childClassIds.includes(item.classId)) return false;
      if (workspace.selectedClassId || workspace.selectedCycleId || workspace.selectedChildId) {
        return visibleClassIds.has(item.classId);
      }
      return true;
    });
  }, [
    tasks,
    visibleClassIds,
    workspace.selectedChild,
    workspace.selectedChildId,
    workspace.selectedClassId,
    workspace.selectedCycleId
  ]);

  const filteredGrades = useMemo(
    () =>
      grades.filter((item) => {
        if (workspace.selectedChildId && item.studentId !== workspace.selectedChildId) return false;
        if (workspace.selectedClassId || workspace.selectedCycleId || workspace.selectedChildId) {
          return visibleClassIds.has(item.classId);
        }
        return true;
      }),
    [grades, visibleClassIds, workspace.selectedChildId, workspace.selectedClassId, workspace.selectedCycleId]
  );

  const attendanceRate = useMemo(() => {
    if (filteredAttendance.length === 0) return 0;
    const presentCount = filteredAttendance.filter((item) => item.status === 'present').length;
    return Math.round((presentCount / filteredAttendance.length) * 100);
  }, [filteredAttendance]);

  const activeTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return filteredTasks.filter((task) => {
      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      return !Number.isNaN(dueDate.getTime()) && dueDate >= today;
    }).length;
  }, [filteredTasks]);
  const recentAnnouncements = useMemo(
    () =>
      announcements.filter((item) => {
        if (workspace.selectedChildId && item.studentId !== workspace.selectedChildId) return false;
        if (workspace.selectedClassId || workspace.selectedCycleId || workspace.selectedChildId) {
          return visibleClassIds.has(item.classId);
        }
        return true;
      }).slice(0, 4),
    [announcements, visibleClassIds, workspace.selectedChildId, workspace.selectedClassId, workspace.selectedCycleId]
  );
  const attendanceAlerts = useMemo(
    () => filteredAttendance.filter((item) => item.status === 'late' || item.status === 'absent').length,
    [filteredAttendance]
  );

  return (
    <FamilyPageShell
      title="Resumen familiar"
      description="Consulta asistencia, tareas y notas de tus hijos desde un mismo panel."
      childrenOptions={workspace.children}
      selectedChildId={workspace.selectedChildId}
      onChangeChild={workspace.setSelectedChildId}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      onChangeCycle={workspace.setSelectedCycleId}
      classList={workspace.filteredClassList}
      selectedClassId={workspace.selectedClassId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadWorkspace}
    >
      <div className="grid gap-4 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hijos visibles</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{workspace.selectedChild ? 1 : workspace.children.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Asistencia</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{attendanceRate}%</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Promedio visible</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{computeAverage(filteredGrades) ?? '-'}</p>
          <p className="mt-2 text-sm text-slate-500">{activeTasks} tareas activas</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Alertas</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{attendanceAlerts}</p>
          <p className="mt-2 text-sm text-slate-500">Tardanzas o ausencias para seguimiento.</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4 p-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Próximas tareas</h2>
            <p className="text-sm text-slate-500">Lo más urgente para acompañar a tiempo.</p>
          </div>
          <DataTable
            emptyMessage="No hay tareas visibles para este contexto."
            rows={filteredTasks.slice(0, 5)}
            columns={[
              { key: 'title', header: 'Tarea', render: (item) => item.title },
              {
                key: 'classId',
                header: 'Curso',
                render: (item) => workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName || workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name || 'Sin curso'
              },
              { key: 'dueDate', header: 'Entrega', render: (item) => formatDate(item.dueDate) },
              { key: 'description', header: 'Detalle', render: (item) => item.description || 'Sin detalle' }
            ]}
          />
        </Card>

        <Card className="space-y-4 p-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Últimos movimientos</h2>
            <p className="text-sm text-slate-500">Asistencia reciente de los hijos visibles.</p>
          </div>
          <DataTable
            emptyMessage="No hay asistencia visible todavía."
            rows={filteredAttendance.slice(0, 5)}
            columns={[
              {
                key: 'studentId',
                header: 'Alumno',
                render: (item) => item.student ? `${item.student.firstName} ${item.student.lastName}` : 'Alumno'
              },
              { key: 'attendanceDate', header: 'Fecha', render: (item) => formatDate(item.attendanceDate) },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => <Badge variant={getAttendanceVariant(item.status)}>{getAttendanceLabel(item.status)}</Badge>
              }
            ]}
          />
        </Card>
      </div>

      <Card className="space-y-4 p-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Avisos recientes</h2>
          <p className="text-sm text-slate-500">Materiales, recordatorios y avisos para acompañar mejor al hijo seleccionado.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {recentAnnouncements.map((announcement) => (
            <div key={`${announcement.id}-${announcement.studentId}`} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink">{announcement.title}</p>
                <Badge>{announcement.type === 'reminder' ? 'Recordatorio' : announcement.type === 'material' ? 'Material' : announcement.type === 'link' ? 'Enlace' : 'Aviso'}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">{announcement.message}</p>
              <p className="mt-2 text-xs text-slate-500">
                {announcement.studentFirstName} {announcement.studentLastName}
              </p>
              <p className="mt-1 text-xs text-slate-400">{formatDate(announcement.createdAt)}</p>
            </div>
          ))}
          {recentAnnouncements.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-500">
              No hay avisos recientes para este contexto.
            </div>
          ) : null}
        </div>
      </Card>
    </FamilyPageShell>
  );
}
