import { useEffect, useMemo, useState } from 'react';
import { getAttendanceByClass, takeAttendance } from '../api/attendance.api';
import { getClassSchedules, getClassStudents } from '../api/classes.api';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Select } from '../components/ui/select';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { AttendanceRecord, Schedule, User } from '../types/domain';

type AttendanceStatus = 'present' | 'absent' | 'late';
type AttendanceDraft = {
  studentId: string;
  status: AttendanceStatus;
  remarks: string;
};

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function formatScheduleLabel(schedule: Schedule) {
  const dayLabels: Record<string, string> = {
    monday: 'Lunes',
    tuesday: 'Martes',
    wednesday: 'Miércoles',
    thursday: 'Jueves',
    friday: 'Viernes',
    saturday: 'Sábado',
    sunday: 'Domingo'
  };

  return `${dayLabels[schedule.dayOfWeek] ?? schedule.dayOfWeek} · ${schedule.startTime} - ${schedule.endTime}${
    schedule.room ? ` · ${schedule.room}` : ''
  }`;
}

export function TeacherAttendancePage() {
  const workspace = useTeacherWorkspace();
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [attendanceDate, setAttendanceDate] = useState(getTodayDate());
  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [drafts, setDrafts] = useState<AttendanceDraft[]>([]);
  const [rowStatusDrafts, setRowStatusDrafts] = useState<Record<string, AttendanceStatus>>({});

  async function loadAttendance(classId = workspace.selectedClassId, date = attendanceDate) {
    if (!classId) {
      setAttendance([]);
      return;
    }

    setAttendance(await getAttendanceByClass(classId, { from: date, to: date }));
  }

  async function loadSupportData(classId = workspace.selectedClassId) {
    if (!classId) {
      setStudents([]);
      setSchedules([]);
      setSelectedScheduleId('');
      setDrafts([]);
      return;
    }

    const [nextStudents, nextSchedules] = await Promise.all([
      getClassStudents(classId),
      getClassSchedules(classId)
    ]);

    setStudents(nextStudents);
    setSchedules(nextSchedules);
    setSelectedScheduleId((current) => current || nextSchedules[0]?.id || '');
  }

  useEffect(() => {
    void loadAttendance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.selectedClassId, attendanceDate]);

  useEffect(() => {
    void loadSupportData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.selectedClassId]);

  useEffect(() => {
    const existingByStudentId = new Map(attendance.map((record) => [record.studentId, record]));
    setDrafts(
      students.map((student) => {
        const existing = existingByStudentId.get(student.id);
        return {
          studentId: student.id,
          status: existing?.status ?? 'absent',
          remarks: existing?.remarks ?? ''
        };
      })
    );
  }, [attendance, students]);

  useEffect(() => {
    setRowStatusDrafts(
      Object.fromEntries(attendance.map((record) => [record.id, record.status as AttendanceStatus]))
    );
  }, [attendance]);

  const selectedSchedule = useMemo(
    () => schedules.find((schedule) => schedule.id === selectedScheduleId) ?? null,
    [schedules, selectedScheduleId]
  );

  function updateDraft(studentId: string, patch: Partial<AttendanceDraft>) {
    setDrafts((current) =>
      current.map((draft) => (draft.studentId === studentId ? { ...draft, ...patch } : draft))
    );
  }

  function applyStatusToAll(status: AttendanceStatus) {
    setDrafts((current) => current.map((draft) => ({ ...draft, status })));
  }

  async function handleSubmit() {
    if (!workspace.selectedClassId || drafts.length === 0) return;

    await takeAttendance({
      classId: workspace.selectedClassId,
      attendanceDate,
      records: drafts.map((draft) => ({
        studentId: draft.studentId,
        status: draft.status,
        remarks: draft.remarks.trim() || undefined
      }))
    });

    setIsModalOpen(false);
    await loadAttendance(workspace.selectedClassId, attendanceDate);
  }

  async function handleQuickUpdate(record: AttendanceRecord) {
    if (!workspace.selectedClassId) {
      return;
    }

    const nextStatus = rowStatusDrafts[record.id] ?? (record.status as AttendanceStatus);

    await takeAttendance({
      classId: workspace.selectedClassId,
      attendanceDate: record.attendanceDate,
      records: [
        {
          studentId: record.studentId,
          status: nextStatus,
          remarks: record.remarks ?? undefined
        }
      ]
    });

    await loadAttendance(workspace.selectedClassId, attendanceDate);
  }

  return (
    <TeacherPageShell
      title="Asistencia"
      description="Registra asistencia por clase y revisa el historial de alumnos."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={async () => {
        await workspace.reloadClasses();
        await loadSupportData();
        await loadAttendance();
      }}
      actions={
        <Button
          onClick={async () => {
            await loadSupportData();
            setIsModalOpen(true);
          }}
          disabled={!workspace.selectedClassId}
        >
          Tomar asistencia
        </Button>
      }
    >
      <Card className="grid gap-4 p-5 md:grid-cols-[220px_auto] md:items-end">
        <label className="space-y-2 text-sm text-slate-600">
          <span className="font-medium text-ink">Fecha</span>
          <Input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} />
        </label>
        <div className="flex gap-2 md:justify-end">
          <Button type="button" variant="secondary" onClick={() => setAttendanceDate(getTodayDate())}>
            Hoy
          </Button>
        </div>
      </Card>

      <DataTable
        emptyMessage="No hay registros de asistencia para la clase seleccionada."
        rows={attendance}
        columns={[
          {
            key: 'studentId',
            header: 'Alumno',
            render: (item) => {
              const student = item.student ?? students.find((entry) => entry.id === item.studentId);
              return student ? `${student.firstName} ${student.lastName}` : item.studentId;
            }
          },
          { key: 'attendanceDate', header: 'Fecha', render: (item) => item.attendanceDate },
          {
            key: 'status',
            header: 'Estado',
            render: (item) => (
              <Badge variant={item.status === 'present' ? 'success' : item.status === 'late' ? 'default' : 'warning'}>
                {item.status === 'present' ? 'Presente' : item.status === 'late' ? 'Tardanza' : 'Ausente'}
              </Badge>
            )
          },
          {
            key: 'actions',
            header: 'Acciones',
            render: (item) => (
              <div className="flex min-w-[240px] items-center gap-2">
                <Select
                  value={rowStatusDrafts[item.id] ?? (item.status as AttendanceStatus)}
                  onChange={(event) =>
                    setRowStatusDrafts((current) => ({
                      ...current,
                      [item.id]: event.target.value as AttendanceStatus
                    }))
                  }
                >
                  <option value="present">Presente</option>
                  <option value="late">Tardanza</option>
                  <option value="absent">Ausente</option>
                </Select>
                <Button type="button" variant="secondary" onClick={() => void handleQuickUpdate(item)}>
                  Guardar
                </Button>
              </div>
            )
          }
        ]}
      />

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Tomar asistencia">
        <div className="space-y-5">
          <Card className="grid gap-3 border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Fecha</span>
              <Input type="date" value={attendanceDate} onChange={(event) => setAttendanceDate(event.target.value)} />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              <span className="font-medium text-ink">Horario</span>
              <Select value={selectedScheduleId} onChange={(event) => setSelectedScheduleId(event.target.value)}>
                <option value="">Sin bloque específico</option>
                {schedules.map((schedule) => (
                  <option key={schedule.id} value={schedule.id}>
                    {formatScheduleLabel(schedule)}
                  </option>
                ))}
              </Select>
            </label>
            <div className="md:col-span-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
              {selectedSchedule
                ? `Bloque seleccionado: ${formatScheduleLabel(selectedSchedule)}`
                : 'Puedes tomar asistencia sin ligar visualmente a un bloque específico.'}
            </div>
          </Card>

          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" type="button" onClick={() => applyStatusToAll('present')}>
              Todos presente
            </Button>
            <Button variant="secondary" type="button" onClick={() => applyStatusToAll('late')}>
              Todos tardanza
            </Button>
            <Button variant="secondary" type="button" onClick={() => applyStatusToAll('absent')}>
              Todos ausente
            </Button>
          </div>

          {students.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
              Esta clase aún no tiene alumnos asignados. Si acabas de aceptar una matrícula, recarga la vista para sincronizarla.
            </div>
          ) : (
            <div className="rounded-[28px] border border-white/70 bg-white/90 shadow-soft">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Alumno</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Estado</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Observación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((student) => {
                      const draft = drafts.find((item) => item.studentId === student.id);

                      return (
                        <tr key={student.id} className="align-top">
                          <td className="px-4 py-4 text-sm text-slate-700">
                            <p className="font-semibold text-ink">{student.firstName} {student.lastName}</p>
                            <p className="text-slate-500">{student.email}</p>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">
                            <Select
                              value={draft?.status ?? 'absent'}
                              onChange={(event) =>
                                updateDraft(student.id, { status: event.target.value as AttendanceStatus })
                              }
                            >
                              <option value="absent">Ausente</option>
                              <option value="present">Presente</option>
                              <option value="late">Tardanza</option>
                            </Select>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700">
                            <Input
                              placeholder="Observación opcional"
                              value={draft?.remarks ?? ''}
                              onChange={(event) => updateDraft(student.id, { remarks: event.target.value })}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void handleSubmit()} disabled={!workspace.selectedClassId || students.length === 0}>
              Guardar asistencia
            </Button>
          </div>
        </div>
      </Modal>
    </TeacherPageShell>
  );
}
