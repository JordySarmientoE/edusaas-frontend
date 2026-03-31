import { FormEvent, useEffect, useState } from 'react';
import { closeClassGrades, getGradesByClass, updateClassGradeConfig } from '../api/grades.api';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { GradeClassSummary } from '../types/domain';

export function TeacherGradesPage() {
  const workspace = useTeacherWorkspace();
  const [summary, setSummary] = useState<GradeClassSummary | null>(null);
  const [form, setForm] = useState({
    examsWeight: '20',
    participationsWeight: '30',
    tasksWeight: '50',
    passingScore: '11',
    minimumAttendancePercentage: '70'
  });
  const [actionError, setActionError] = useState('');

  async function loadGrades(classId = workspace.selectedClassId) {
    if (!classId) {
      setSummary(null);
      return;
    }

    const nextSummary = await getGradesByClass(classId);
    setSummary(nextSummary);
    setForm({
      examsWeight: String(nextSummary.config.examsWeight),
      participationsWeight: String(nextSummary.config.participationsWeight),
      tasksWeight: String(nextSummary.config.tasksWeight),
      passingScore: String(nextSummary.config.passingScore),
      minimumAttendancePercentage: String(nextSummary.config.minimumAttendancePercentage)
    });
  }

  useEffect(() => {
    void loadGrades();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.selectedClassId]);

  async function handleSaveConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace.selectedClassId) {
      return;
    }

    setActionError('');
    try {
      const nextConfig = await updateClassGradeConfig(workspace.selectedClassId, {
        examsWeight: Number(form.examsWeight),
        participationsWeight: Number(form.participationsWeight),
        tasksWeight: Number(form.tasksWeight),
        passingScore: Number(form.passingScore),
        minimumAttendancePercentage: Number(form.minimumAttendancePercentage)
      });
      setSummary((current) => (current ? { ...current, config: nextConfig } : current));
      await loadGrades(workspace.selectedClassId);
    } catch {
      setActionError('No se pudo guardar la configuración de evaluación.');
    }
  }

  async function handleCloseCourse() {
    if (!workspace.selectedClassId) {
      return;
    }

    setActionError('');
    try {
      await closeClassGrades(workspace.selectedClassId);
      await loadGrades(workspace.selectedClassId);
    } catch {
      setActionError('No se pudo cerrar el curso.');
    }
  }

  return (
    <TeacherPageShell
      title="Notas"
      description="Revisa el consolidado de notas por clase y ciclo. Las evaluaciones se registran y califican desde Tareas."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
      actions={
        <Button variant="secondary" onClick={() => void handleCloseCourse()} disabled={!summary || summary.config.isClosed}>
          Cerrar curso
        </Button>
      }
    >
      <Card className="grid gap-4 sm:grid-cols-3 p-5">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Estudiantes</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{summary?.students.length ?? 0}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Nota mínima</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{summary?.config.passingScore ?? '-'}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Clase activa</p>
          <p className="mt-3 text-lg font-semibold text-ink">
            {workspace.selectedClass?.displayName || workspace.selectedClass?.name || 'Sin selección'}
          </p>
        </div>
      </Card>

      {!workspace.selectedClassId ? (
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
          Selecciona una clase para visualizar el gradebook.
        </div>
      ) : !workspace.selectedCycleId ? (
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
          Selecciona un ciclo para ver y registrar notas.
        </div>
      ) : !summary || summary.students.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
          Esta clase no tiene estudiantes asignados todavía.
        </div>
      ) : (
        <>
        <Card className="space-y-4 p-5">
          {actionError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {actionError}
            </div>
          ) : null}
          <form className="grid gap-4 md:grid-cols-5" onSubmit={(event) => void handleSaveConfig(event)}>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Exámenes %</span>
              <Input value={form.examsWeight} disabled={summary.config.isClosed} onChange={(event) => setForm((current) => ({ ...current, examsWeight: event.target.value }))} />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Participaciones %</span>
              <Input value={form.participationsWeight} disabled={summary.config.isClosed} onChange={(event) => setForm((current) => ({ ...current, participationsWeight: event.target.value }))} />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Tareas %</span>
              <Input value={form.tasksWeight} disabled={summary.config.isClosed} onChange={(event) => setForm((current) => ({ ...current, tasksWeight: event.target.value }))} />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Nota mínima</span>
              <Input value={form.passingScore} disabled={summary.config.isClosed} onChange={(event) => setForm((current) => ({ ...current, passingScore: event.target.value }))} />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Asistencia mínima %</span>
              <Input value={form.minimumAttendancePercentage} disabled={summary.config.isClosed} onChange={(event) => setForm((current) => ({ ...current, minimumAttendancePercentage: event.target.value }))} />
            </label>
            <div className="md:col-span-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              <span>
                Estado del curso:{' '}
                <span className="font-semibold text-ink">{summary.config.isClosed ? 'Cerrado' : 'Abierto'}</span>
              </span>
              <Button type="submit" disabled={summary.config.isClosed}>
                Guardar configuración
              </Button>
            </div>
            <div className="md:col-span-5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Aprobación: nota mínima <span className="font-semibold text-ink">{summary.config.passingScore}</span> y asistencia mínima <span className="font-semibold text-ink">{summary.config.minimumAttendancePercentage}%</span>.
            </div>
          </form>
        </Card>

        <Card className="space-y-4 p-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 overflow-hidden rounded-[28px] border border-white/70 bg-white/90 shadow-soft">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Alumno
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Exámenes</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Participaciones</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Tareas</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Asistencia</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Final
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.students.map((student) => {
                  return (
                    <tr key={student.studentId} className="align-top">
                      <td className="px-4 py-4 text-sm text-slate-700">
                        <p className="font-semibold text-ink">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-slate-500">{student.email}</p>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">{student.examsAverage.toFixed(2)}</td>
                      <td className="px-4 py-4 text-sm text-slate-700">{student.participationsAverage.toFixed(2)}</td>
                      <td className="px-4 py-4 text-sm text-slate-700">{student.tasksAverage.toFixed(2)}</td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        <div className="space-y-1">
                          <p className="font-semibold text-ink">
                            {student.attendedRecords}/{student.totalAttendanceRecords}
                          </p>
                          <p className="text-xs text-slate-500">{student.attendancePercentage.toFixed(2)}%</p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        <div className="space-y-1">
                          <p className="font-semibold text-ink">{student.finalScore.toFixed(2)}</p>
                          <Badge variant={summary.config.isClosed ? 'warning' : 'success'}>{student.finalScaledScore}</Badge>
                          <p className="text-xs text-slate-500">
                            {student.gradedActivities} actividad{student.gradedActivities === 1 ? '' : 'es'}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        <Badge variant={student.status === 'passed' ? 'success' : 'warning'}>
                          {student.status === 'passed'
                            ? 'Aprobado'
                            : student.status === 'failed_attendance'
                              ? 'Desaprobado por asistencia'
                              : student.status === 'failed_both'
                                ? 'Desaprobado por nota y asistencia'
                                : 'Desaprobado por nota'}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        </>
      )}
    </TeacherPageShell>
  );
}
