import { useEffect, useMemo, useState } from 'react';
import { getMyGrades } from '../api/grades.api';
import { exportMyReportCardPdf } from '../api/reports.api';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
import { downloadBase64File } from '../lib/download';
import type { GradeClassSummary } from '../types/domain';

export function StudentGradesPage() {
  const workspace = useStudentWorkspace();
  const [summaries, setSummaries] = useState<GradeClassSummary[]>([]);

  useEffect(() => {
    if (!workspace.selectedCycleId) {
      setSummaries([]);
      return;
    }

    void getMyGrades(workspace.selectedCycleId).then(setSummaries);
  }, [workspace.selectedCycleId]);

  const filteredSummaries = useMemo(
    () => summaries.filter((item) => !workspace.selectedClassId || item.classId === workspace.selectedClassId),
    [summaries, workspace.selectedClassId]
  );

  const visibleStudents = filteredSummaries.map((item) => item.students[0]).filter(Boolean);
  const average = useMemo(() => {
    if (visibleStudents.length === 0) return null;
    return Number((visibleStudents.reduce((sum, item) => sum + item.finalScore, 0) / visibleStudents.length).toFixed(2));
  }, [visibleStudents]);

  async function handleDownloadReportCard() {
    if (!workspace.selectedCycleId) {
      return;
    }

    const result = await exportMyReportCardPdf({ cycleId: workspace.selectedCycleId });
    const cycleName =
      workspace.cycleOptions.find((cycle) => cycle.id === workspace.selectedCycleId)?.name ?? 'ciclo';
    downloadBase64File(
      result.contentBase64,
      `libreta-${cycleName}`.toLowerCase().replace(/\s+/g, '-') + '.pdf',
      'application/pdf'
    );
  }

  return (
    <StudentPageShell
      title="Notas"
      description="Visualiza tus notas consolidadas del ciclo seleccionado."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <div className="flex justify-end">
        <Button onClick={() => void handleDownloadReportCard()} disabled={!workspace.selectedCycleId}>
          Descargar libreta
        </Button>
      </div>

      <Card className="grid gap-4 sm:grid-cols-3 p-5">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Evaluaciones</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{visibleStudents.reduce((sum, item) => sum + item.gradedActivities, 0)}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Promedio</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{average ?? '-'}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Ciclo activo</p>
          <p className="mt-3 text-lg font-semibold text-ink">
            {workspace.cycleOptions.find((cycle) => cycle.id === workspace.selectedCycleId)?.name ?? 'Sin selección'}
          </p>
        </div>
      </Card>

      <DataTable
        emptyMessage={
          workspace.selectedCycleId
            ? 'No hay notas registradas para el ciclo seleccionado.'
            : 'Selecciona un ciclo para revisar tus notas.'
        }
        rows={filteredSummaries}
        columns={[
          {
            key: 'classId',
            header: 'Curso',
            render: (item) =>
              workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
              workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
              'Sin curso'
          },
          { key: 'examsAverage', header: 'Exámenes', render: (item) => item.students[0]?.examsAverage.toFixed(2) ?? '-' },
          { key: 'participationsAverage', header: 'Participaciones', render: (item) => item.students[0]?.participationsAverage.toFixed(2) ?? '-' },
          { key: 'tasksAverage', header: 'Tareas', render: (item) => item.students[0]?.tasksAverage.toFixed(2) ?? '-' },
          { key: 'attendance', header: 'Asistencia', render: (item) => `${item.students[0]?.attendedRecords ?? 0}/${item.students[0]?.totalAttendanceRecords ?? 0} (${item.students[0]?.attendancePercentage.toFixed(2) ?? '0.00'}%)` },
          { key: 'finalScore', header: 'Final', render: (item) => item.students[0]?.finalScore.toFixed(2) ?? '-' },
          { key: 'finalScaledScore', header: 'Escala', render: (item) => <Badge variant={item.config.isClosed ? 'warning' : 'success'}>{item.students[0]?.finalScaledScore ?? '-'}</Badge> },
          {
            key: 'feedback',
            header: 'Comentario reciente',
            render: (item) =>
              item.students[0]?.latestFeedback ? (
                <div className="space-y-1">
                  {item.students[0]?.latestFeedbackTaskTitle ? (
                    <p className="text-xs font-medium text-slate-500">{item.students[0]?.latestFeedbackTaskTitle}</p>
                  ) : null}
                  <p className="text-sm text-slate-600">{item.students[0]?.latestFeedback}</p>
                </div>
              ) : (
                <span className="text-slate-400">Sin comentario</span>
              )
          },
          {
            key: 'status',
            header: 'Estado',
            render: (item) => (
              <Badge variant={item.students[0]?.status === 'passed' ? 'success' : 'warning'}>
                {item.students[0]?.status === 'passed'
                  ? 'Aprobado'
                  : item.students[0]?.status === 'failed_attendance'
                    ? 'Desaprobado por asistencia'
                    : item.students[0]?.status === 'failed_both'
                      ? 'Desaprobado por nota y asistencia'
                      : 'Desaprobado por nota'}
              </Badge>
            )
          }
        ]}
      />
    </StudentPageShell>
  );
}
