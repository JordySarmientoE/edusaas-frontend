import { useEffect, useMemo, useState } from 'react';
import { getMyAnnouncements } from '../api/announcements.api';
import { getMyAttendance } from '../api/attendance.api';
import { getMyGrades } from '../api/grades.api';
import { getMyTasks } from '../api/tasks.api';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
import type { AttendanceRecord, GradeClassSummary, StudentAnnouncement, StudentTask } from '../types/domain';

const dateFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function getAttendanceBadgeVariant(status: AttendanceRecord['status']) {
  if (status === 'present') {
    return 'success';
  }

  if (status === 'late') {
    return 'warning';
  }

  return 'default';
}

function getAttendanceLabel(status: AttendanceRecord['status']) {
  if (status === 'present') {
    return 'Presente';
  }

  if (status === 'late') {
    return 'Tardanza';
  }

  return 'Ausente';
}

function computeAverage(summaries: GradeClassSummary[]) {
  if (summaries.length === 0) {
    return null;
  }

  const total = summaries.reduce((sum, item) => sum + (item.students[0]?.finalScore ?? 0), 0);
  return Number((total / summaries.length).toFixed(2));
}

export function StudentOverviewPage() {
  const workspace = useStudentWorkspace();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [tasks, setTasks] = useState<StudentTask[]>([]);
  const [grades, setGrades] = useState<GradeClassSummary[]>([]);
  const [announcements, setAnnouncements] = useState<StudentAnnouncement[]>([]);

  useEffect(() => {
    async function load() {
      const [attendanceResult, tasksResult, announcementsResult] = await Promise.all([
        getMyAttendance(),
        getMyTasks(),
        getMyAnnouncements()
      ]);

      setAttendance(attendanceResult);
      setTasks(tasksResult);
      setAnnouncements(announcementsResult);
    }

    void load();
  }, []);

  useEffect(() => {
    if (!workspace.selectedCycleId) {
      setGrades([]);
      return;
    }

    void getMyGrades(workspace.selectedCycleId).then(setGrades);
  }, [workspace.selectedCycleId]);

  const filteredAttendance = useMemo(
    () =>
      attendance.filter((record) => {
        if (workspace.selectedClassId) {
          return record.classId === workspace.selectedClassId;
        }

        if (workspace.selectedCycleId) {
          return workspace.filteredClassList.some((schoolClass) => schoolClass.id === record.classId);
        }

        return true;
      }),
    [attendance, workspace.filteredClassList, workspace.selectedClassId, workspace.selectedCycleId]
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (workspace.selectedClassId) {
          return task.classId === workspace.selectedClassId;
        }

        if (workspace.selectedCycleId) {
          return workspace.filteredClassList.some((schoolClass) => schoolClass.id === task.classId);
        }

        return true;
      }),
    [tasks, workspace.filteredClassList, workspace.selectedClassId, workspace.selectedCycleId]
  );

  const attendanceSummary = useMemo(() => {
    const presents = filteredAttendance.filter((record) => record.status === 'present').length;
    if (filteredAttendance.length === 0) {
      return 0;
    }

    return Math.round((presents / filteredAttendance.length) * 100);
  }, [filteredAttendance]);

  const pendingTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return filteredTasks.filter((task) => {
      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      return !Number.isNaN(dueDate.getTime()) && dueDate >= today;
    }).length;
  }, [filteredTasks]);

  const gradeAverage = useMemo(() => computeAverage(grades), [grades]);
  const recentAnnouncements = useMemo(
    () =>
      announcements
        .filter((item) => !workspace.selectedClassId || item.classId === workspace.selectedClassId)
        .slice(0, 4),
    [announcements, workspace.selectedClassId]
  );
  const lateOrAbsentCount = useMemo(
    () => filteredAttendance.filter((record) => record.status === 'late' || record.status === 'absent').length,
    [filteredAttendance]
  );

  return (
    <StudentPageShell
      title="Resumen"
      description="Consulta tu progreso general, próximas tareas y tu rendimiento del ciclo activo."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <div className="grid gap-4 xl:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Asistencia</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{attendanceSummary}%</p>
          <p className="mt-2 text-sm text-slate-500">{filteredAttendance.length} registros visibles</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tareas pendientes</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{pendingTasks}</p>
          <p className="mt-2 text-sm text-slate-500">{filteredTasks.length} tareas visibles en total</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Promedio del ciclo</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{gradeAverage ?? '-'}</p>
          <p className="mt-2 text-sm text-slate-500">{grades.reduce((sum, item) => sum + (item.students[0]?.gradedActivities ?? 0), 0)} actividades calificadas</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Alertas</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{lateOrAbsentCount}</p>
          <p className="mt-2 text-sm text-slate-500">Tardanzas o ausencias en el contexto visible.</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4 p-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Próximas tareas</h2>
            <p className="text-sm text-slate-500">Las actividades más recientes para que no se te pase ninguna fecha.</p>
          </div>
          <DataTable
            emptyMessage="No tienes tareas registradas todavía."
            rows={filteredTasks.slice(0, 5)}
            columns={[
              { key: 'title', header: 'Tarea', render: (item) => item.title },
              {
                key: 'classId',
                header: 'Curso',
                render: (item) =>
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
                  'Sin curso'
              },
              { key: 'dueDate', header: 'Entrega', render: (item) => formatDate(item.dueDate) },
              { key: 'description', header: 'Detalle', render: (item) => item.description || 'Sin detalle' }
            ]}
          />
        </Card>

        <Card className="space-y-4 p-4">
          <div>
            <h2 className="text-lg font-semibold text-ink">Últimos movimientos</h2>
            <p className="text-sm text-slate-500">Un vistazo rápido a tu asistencia reciente.</p>
          </div>
          <DataTable
            emptyMessage="No hay movimientos recientes de asistencia."
            rows={filteredAttendance.slice(0, 5)}
            columns={[
              { key: 'attendanceDate', header: 'Fecha', render: (item) => formatDate(item.attendanceDate) },
              {
                key: 'classId',
                header: 'Curso',
                render: (item) =>
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
                  'Sin curso'
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => (
                  <Badge variant={getAttendanceBadgeVariant(item.status)}>{getAttendanceLabel(item.status)}</Badge>
                )
              },
              { key: 'remarks', header: 'Observación', render: (item) => item.remarks || 'Sin observación' }
            ]}
          />
        </Card>
      </div>

      <Card className="space-y-4 p-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">Avisos recientes</h2>
          <p className="text-sm text-slate-500">Recordatorios y materiales que vale la pena revisar antes de la próxima clase.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {recentAnnouncements.map((announcement) => (
            <div key={announcement.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-ink">{announcement.title}</p>
                <Badge>{announcement.type === 'reminder' ? 'Recordatorio' : announcement.type === 'material' ? 'Material' : announcement.type === 'link' ? 'Enlace' : 'Aviso'}</Badge>
              </div>
              <p className="mt-2 text-sm text-slate-600">{announcement.message}</p>
              <p className="mt-2 text-xs text-slate-400">{formatDate(announcement.createdAt)}</p>
            </div>
          ))}
          {recentAnnouncements.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-500">
              No hay avisos recientes para este contexto.
            </div>
          ) : null}
        </div>
      </Card>
    </StudentPageShell>
  );
}
