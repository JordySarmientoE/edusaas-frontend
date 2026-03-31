import { useEffect, useMemo, useState } from 'react';
import { getChildrenAttendance } from '../api/attendance.api';
import { FamilyPageShell } from '../components/family/family-page-shell';
import { Badge } from '../components/ui/badge';
import { DataTable } from '../components/ui/data-table';
import { useFamilyWorkspace } from '../hooks/useFamilyWorkspace';
import type { AttendanceRecord } from '../types/domain';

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

export function FamilyAttendancePage() {
  const workspace = useFamilyWorkspace();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    void getChildrenAttendance().then(setAttendance);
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

  return (
    <FamilyPageShell
      title="Asistencia"
      description="Revisa presencias, tardanzas y observaciones de tus hijos."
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
      <DataTable
        emptyMessage="No hay registros de asistencia para este contexto."
        rows={filteredAttendance}
        columns={[
          {
            key: 'studentId',
            header: 'Alumno',
            render: (item) => item.student ? `${item.student.firstName} ${item.student.lastName}` : 'Alumno'
          },
          {
            key: 'classId',
            header: 'Curso',
            render: (item) => workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName || workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name || 'Sin curso'
          },
          { key: 'attendanceDate', header: 'Fecha', render: (item) => formatDate(item.attendanceDate) },
          {
            key: 'status',
            header: 'Estado',
            render: (item) => <Badge variant={getAttendanceVariant(item.status)}>{getAttendanceLabel(item.status)}</Badge>
          },
          { key: 'remarks', header: 'Observación', render: (item) => item.remarks || 'Sin observación' }
        ]}
      />
    </FamilyPageShell>
  );
}
