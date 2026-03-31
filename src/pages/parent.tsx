import { useEffect, useMemo, useState } from 'react';
import { getChildrenAttendance } from '../api/attendance.api';
import { getChildrenGrades } from '../api/grades.api';
import { getChildrenTasks } from '../api/tasks.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { PageHeader } from '../components/ui/page-header';
import type { AttendanceRecord, ParentGradeSummary, Task } from '../types/domain';

export function ParentPage() {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [grades, setGrades] = useState<ParentGradeSummary[]>([]);

  useEffect(() => {
    async function load() {
      const [attendanceResult, tasksResult, gradesResult] = await Promise.all([
        getChildrenAttendance(),
        getChildrenTasks(),
        getChildrenGrades()
      ]);
      setAttendance(attendanceResult);
      setTasks(tasksResult);
      setGrades(gradesResult);
    }

    void load();
  }, []);

  const studentCount = useMemo(
    () => new Set([...attendance.map((item) => item.studentId), ...grades.map((item) => item.studentId)]).size,
    [attendance, grades]
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Vista familiar"
          description="Seguimiento consolidado de asistencia, tareas y notas para padres o tutores."
        />

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hijos detectados</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{studentCount}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Tareas visibles</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{tasks.length}</p>
          </Card>
          <Card>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Notas visibles</p>
            <p className="mt-3 text-3xl font-semibold text-ink">{grades.length}</p>
          </Card>
        </div>

        <DataTable
          emptyMessage="No hay asistencia disponible para los hijos vinculados."
          rows={attendance}
          columns={[
            { key: 'studentId', header: 'Alumno', render: (item) => item.studentId },
            { key: 'date', header: 'Fecha', render: (item) => item.attendanceDate },
            { key: 'status', header: 'Estado', render: (item) => <Badge>{item.status}</Badge> }
          ]}
        />

        <DataTable
          emptyMessage="No hay tareas visibles para los hijos vinculados."
          rows={tasks}
          columns={[
            { key: 'title', header: 'Tarea', render: (item) => item.title },
            { key: 'classId', header: 'Clase', render: (item) => item.classId },
            { key: 'dueDate', header: 'Entrega', render: (item) => item.dueDate }
          ]}
        />

        <DataTable
          emptyMessage="No hay notas visibles para los hijos vinculados."
          rows={grades}
          columns={[
            { key: 'studentId', header: 'Alumno', render: (item) => `${item.studentFirstName} ${item.studentLastName}` },
            { key: 'course', header: 'Clase', render: (item) => item.classId },
            { key: 'score', header: 'Resultado', render: (item) => `${item.students[0]?.finalScore ?? '-'} / ${item.students[0]?.finalScaledScore ?? '-'}` }
          ]}
        />
      </div>
    </AppShell>
  );
}
