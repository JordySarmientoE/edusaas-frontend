import { useEffect, useMemo, useState } from 'react';
import { getMyAttendance } from '../api/attendance.api';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { DataTable } from '../components/ui/data-table';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
import type { AttendanceRecord } from '../types/domain';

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

export function StudentAttendancePage() {
  const workspace = useStudentWorkspace();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    void getMyAttendance().then(setAttendance);
  }, []);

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

  return (
    <StudentPageShell
      title="Asistencia"
      description="Revisa tu historial de asistencia, tardanzas y observaciones registradas."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <DataTable
        emptyMessage="No hay registros de asistencia todavía."
        rows={filteredAttendance}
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
            render: (item) => <Badge variant={getAttendanceBadgeVariant(item.status)}>{getAttendanceLabel(item.status)}</Badge>
          },
          { key: 'remarks', header: 'Observación', render: (item) => item.remarks || 'Sin observación' }
        ]}
      />
    </StudentPageShell>
  );
}
