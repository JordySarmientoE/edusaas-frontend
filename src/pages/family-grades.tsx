import { useEffect, useMemo, useState } from 'react';
import { getChildrenGrades } from '../api/grades.api';
import { exportChildReportCardPdf } from '../api/reports.api';
import { FamilyPageShell } from '../components/family/family-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useFamilyWorkspace } from '../hooks/useFamilyWorkspace';
import { downloadBase64File } from '../lib/download';
import type { ParentGradeSummary } from '../types/domain';

export function FamilyGradesPage() {
  const workspace = useFamilyWorkspace();
  const [grades, setGrades] = useState<ParentGradeSummary[]>([]);

  useEffect(() => {
    void getChildrenGrades().then(setGrades);
  }, []);

  const visibleClassIds = useMemo(
    () => new Set((workspace.selectedClassId ? [workspace.selectedClassId] : workspace.filteredClassList.map((item) => item.id))),
    [workspace.filteredClassList, workspace.selectedClassId]
  );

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

  async function handleDownloadReportCard() {
    if (!workspace.selectedCycleId || !workspace.selectedChildId) {
      return;
    }

    const result = await exportChildReportCardPdf({
      cycleId: workspace.selectedCycleId,
      studentId: workspace.selectedChildId
    });
    const childName = workspace.selectedChild
      ? `${workspace.selectedChild.firstName}-${workspace.selectedChild.lastName}`
      : 'hijo';
    downloadBase64File(
      result.contentBase64,
      `libreta-${childName}`.toLowerCase().replace(/\s+/g, '-') + '.pdf',
      'application/pdf'
    );
  }

  return (
    <FamilyPageShell
      title="Notas"
      description="Visualiza las evaluaciones registradas para tus hijos."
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
      <div className="flex justify-end">
        <Button
          onClick={() => void handleDownloadReportCard()}
          disabled={!workspace.selectedCycleId || !workspace.selectedChildId}
        >
          Descargar libreta
        </Button>
      </div>

      <Card className="grid gap-4 p-5 sm:grid-cols-3">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Evaluaciones</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{filteredGrades.reduce((sum, item) => sum + (item.students[0]?.gradedActivities ?? 0), 0)}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Promedio visible</p>
          <p className="mt-3 text-3xl font-semibold text-ink">
            {filteredGrades.length > 0 ? Number((filteredGrades.reduce((sum, item) => sum + (item.students[0]?.finalScore ?? 0), 0) / filteredGrades.length).toFixed(2)) : '-'}
          </p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Hijo</p>
          <p className="mt-3 text-lg font-semibold text-ink">
            {workspace.selectedChild ? `${workspace.selectedChild.firstName} ${workspace.selectedChild.lastName}` : 'Todos'}
          </p>
        </div>
      </Card>

      <DataTable
        emptyMessage="No hay notas visibles para este contexto."
        rows={filteredGrades}
        columns={[
          {
            key: 'studentId',
            header: 'Alumno',
            render: (item) => `${item.studentFirstName} ${item.studentLastName}`
          },
          {
            key: 'classId',
            header: 'Curso',
            render: (item) => workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName || workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name || 'Sin curso'
          },
          { key: 'examsAverage', header: 'Exámenes', render: (item) => item.students[0]?.examsAverage.toFixed(2) ?? '-' },
          { key: 'participationsAverage', header: 'Participaciones', render: (item) => item.students[0]?.participationsAverage.toFixed(2) ?? '-' },
          { key: 'tasksAverage', header: 'Tareas', render: (item) => item.students[0]?.tasksAverage.toFixed(2) ?? '-' },
          { key: 'attendance', header: 'Asistencia', render: (item) => `${item.students[0]?.attendedRecords ?? 0}/${item.students[0]?.totalAttendanceRecords ?? 0} (${item.students[0]?.attendancePercentage.toFixed(2) ?? '0.00'}%)` },
          { key: 'finalScore', header: 'Final', render: (item) => item.students[0]?.finalScore.toFixed(2) ?? '-' },
          { key: 'scaledScore', header: 'Escala', render: (item) => <Badge variant={item.config.isClosed ? 'warning' : 'success'}>{item.students[0]?.finalScaledScore ?? '-'}</Badge> },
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
    </FamilyPageShell>
  );
}
