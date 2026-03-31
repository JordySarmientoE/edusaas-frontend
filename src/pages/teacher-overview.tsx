import { useEffect, useMemo, useState } from 'react';
import { getAnnouncementsByClass } from '../api/announcements.api';
import { getAttendanceByClass } from '../api/attendance.api';
import { getClassSchedules } from '../api/classes.api';
import { getTasksByClass } from '../api/tasks.api';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { Announcement, AttendanceRecord, Schedule, Task } from '../types/domain';

const DAY_LABELS: Record<string, string> = {
  monday: 'Lunes',
  tuesday: 'Martes',
  wednesday: 'Miércoles',
  thursday: 'Jueves',
  friday: 'Viernes',
  saturday: 'Sábado',
  sunday: 'Domingo'
};

const dateFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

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

export function TeacherOverviewPage() {
  const workspace = useTeacherWorkspace();
  const [tasksByClass, setTasksByClass] = useState<Record<string, Task[]>>({});
  const [announcementsByClass, setAnnouncementsByClass] = useState<Record<string, Announcement[]>>({});
  const [attendanceByClass, setAttendanceByClass] = useState<Record<string, AttendanceRecord[]>>({});
  const [schedulesByClass, setSchedulesByClass] = useState<Record<string, Schedule[]>>({});

  useEffect(() => {
    async function load() {
      if (workspace.classList.length === 0) {
        setTasksByClass({});
        setAnnouncementsByClass({});
        setAttendanceByClass({});
        setSchedulesByClass({});
        return;
      }

      const entries = await Promise.all(
        workspace.classList.map(async (schoolClass) => {
          const [tasksResult, announcementsResult, attendanceResult, schedulesResult] = await Promise.all([
            getTasksByClass(schoolClass.id, { limit: 50 }),
            getAnnouncementsByClass(schoolClass.id, { limit: 20 }),
            getAttendanceByClass(schoolClass.id),
            getClassSchedules(schoolClass.id)
          ]);

          return [
            schoolClass.id,
            {
              tasks: tasksResult.data,
              announcements: announcementsResult.data,
              attendance: attendanceResult,
              schedules: schedulesResult
            }
          ] as const;
        })
      );

      setTasksByClass(Object.fromEntries(entries.map(([classId, value]) => [classId, value.tasks])));
      setAnnouncementsByClass(Object.fromEntries(entries.map(([classId, value]) => [classId, value.announcements])));
      setAttendanceByClass(Object.fromEntries(entries.map(([classId, value]) => [classId, value.attendance])));
      setSchedulesByClass(Object.fromEntries(entries.map(([classId, value]) => [classId, value.schedules])));
    }

    void load();
  }, [workspace.classList]);

  const visibleClassIds = useMemo(
    () => new Set((workspace.selectedClassId ? [workspace.selectedClassId] : workspace.filteredClassList.map((item) => item.id))),
    [workspace.filteredClassList, workspace.selectedClassId]
  );

  const visibleTasks = useMemo(
    () =>
      Object.entries(tasksByClass)
        .filter(([classId]) => visibleClassIds.has(classId))
        .flatMap(([classId, items]) => items.map((item) => ({ ...item, classId }))),
    [tasksByClass, visibleClassIds]
  );

  const visibleAnnouncements = useMemo(
    () =>
      Object.entries(announcementsByClass)
        .filter(([classId]) => visibleClassIds.has(classId))
        .flatMap(([classId, items]) => items.map((item) => ({ ...item, classId })))
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()),
    [announcementsByClass, visibleClassIds]
  );

  const visibleAttendance = useMemo(
    () =>
      Object.entries(attendanceByClass)
        .filter(([classId]) => visibleClassIds.has(classId))
        .flatMap(([classId, items]) => items.map((item) => ({ ...item, classId })))
        .sort((left, right) => new Date(right.attendanceDate).getTime() - new Date(left.attendanceDate).getTime()),
    [attendanceByClass, visibleClassIds]
  );

  const visibleSchedules = useMemo(
    () =>
      Object.entries(schedulesByClass)
        .filter(([classId]) => visibleClassIds.has(classId))
        .flatMap(([classId, items]) => items.map((item) => ({ ...item, classId }))),
    [schedulesByClass, visibleClassIds]
  );

  const pendingTasks = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return visibleTasks.filter((task) => {
      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      return !Number.isNaN(dueDate.getTime()) && dueDate >= today;
    }).length;
  }, [visibleTasks]);

  const attendanceAlerts = useMemo(
    () => visibleAttendance.filter((record) => record.status === 'absent' || record.status === 'late').length,
    [visibleAttendance]
  );

  const nextClassBlock = useMemo(() => {
    if (visibleSchedules.length === 0) return null;

    const dayOrder = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    return [...visibleSchedules].sort((left, right) => {
      const dayDiff = dayOrder.indexOf(left.dayOfWeek) - dayOrder.indexOf(right.dayOfWeek);
      if (dayDiff !== 0) return dayDiff;
      return left.startTime.localeCompare(right.startTime);
    })[0];
  }, [visibleSchedules]);

  return (
    <TeacherPageShell
      title="Panel docente"
      description="Sigue tus clases, actividades y alertas del ciclo activo desde un solo lugar."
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
        <Card className="rounded-[28px] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Clases visibles</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{workspace.selectedClass ? 1 : workspace.filteredClassList.length}</p>
          <p className="mt-2 text-sm text-slate-500">Filtro listo para trabajar sin mezclar secciones.</p>
        </Card>
        <Card className="rounded-[28px] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Actividades activas</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{pendingTasks}</p>
          <p className="mt-2 text-sm text-slate-500">Pendientes o vigentes en el contexto actual.</p>
        </Card>
        <Card className="rounded-[28px] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Alertas de asistencia</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{attendanceAlerts}</p>
          <p className="mt-2 text-sm text-slate-500">Ausencias o tardanzas registradas recientemente.</p>
        </Card>
        <Card className="rounded-[28px] p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Próximo bloque</p>
          <p className="mt-3 text-xl font-semibold text-ink">
            {nextClassBlock ? `${DAY_LABELS[nextClassBlock.dayOfWeek] ?? nextClassBlock.dayOfWeek} · ${nextClassBlock.startTime}` : 'Sin horario'}
          </p>
          <p className="mt-2 text-sm text-slate-500">Resumen rápido para abrir el día con foco.</p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="space-y-4 p-5">
          <div>
            <h2 className="text-lg font-semibold text-ink">Actividades recientes</h2>
            <p className="text-sm text-slate-500">Tus publicaciones más cercanas para revisar entregas y fechas.</p>
          </div>
          <DataTable
            emptyMessage="No hay actividades visibles para este contexto."
            rows={visibleTasks.slice(0, 6)}
            columns={[
              { key: 'title', header: 'Actividad', render: (item) => item.title },
              {
                key: 'classId',
                header: 'Curso',
                render: (item) =>
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
                  workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
                  'Sin curso'
              },
              { key: 'dueDate', header: 'Entrega', render: (item) => formatDate(item.dueDate) },
              { key: 'taskType', header: 'Tipo', render: (item) => <Badge>{item.taskType === 'exam' ? 'Examen' : item.taskType === 'practice' ? 'Práctica' : item.taskType === 'project' ? 'Proyecto' : item.taskType === 'participation' ? 'Participación' : item.taskType === 'other' ? 'Actividad' : 'Tarea'}</Badge> }
            ]}
          />
        </Card>

        <div className="space-y-6">
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">Avisos recientes</h2>
              <p className="text-sm text-slate-500">Lo último que publicaste para tus clases visibles.</p>
            </div>
            <div className="space-y-3">
              {visibleAnnouncements.slice(0, 4).map((announcement) => (
                <div key={announcement.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-ink">{announcement.title}</p>
                    <Badge>{announcement.type === 'reminder' ? 'Recordatorio' : announcement.type === 'material' ? 'Material' : announcement.type === 'link' ? 'Enlace' : 'Aviso'}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{announcement.message}</p>
                  <p className="mt-2 text-xs text-slate-400">{formatDate(announcement.createdAt)}</p>
                </div>
              ))}
              {visibleAnnouncements.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-4 text-sm text-slate-500">
                  No hay avisos recientes en este contexto.
                </div>
              ) : null}
            </div>
          </Card>

          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-lg font-semibold text-ink">Asistencia reciente</h2>
              <p className="text-sm text-slate-500">Señales rápidas para detectar seguimiento pendiente.</p>
            </div>
            <DataTable
              emptyMessage="No hay registros recientes de asistencia."
              rows={visibleAttendance.slice(0, 5)}
              columns={[
                { key: 'attendanceDate', header: 'Fecha', render: (item) => formatDate(item.attendanceDate) },
                { key: 'student', header: 'Alumno', render: (item) => item.student ? `${item.student.firstName} ${item.student.lastName}` : 'Alumno' },
                { key: 'status', header: 'Estado', render: (item) => <Badge variant={getAttendanceVariant(item.status)}>{getAttendanceLabel(item.status)}</Badge> }
              ]}
            />
          </Card>
        </div>
      </div>
    </TeacherPageShell>
  );
}
