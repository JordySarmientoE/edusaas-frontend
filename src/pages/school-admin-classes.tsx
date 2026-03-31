import { FormEvent, useEffect, useMemo, useState } from 'react';
import { AxiosError } from 'axios';
import { getAcademicCycles, getCourses, getSectionsByCycle } from '../api/academic.api';
import {
  assignTeacher,
  createClass,
  deleteSchedule,
  getClasses,
  getClassSchedules,
  setSchedule,
  updateSchedule
} from '../api/classes.api';
import { getUsers } from '../api/users.api';
import { AppShell } from '../components/layout/app-shell';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import type { AcademicCycle, Course, Schedule, SchoolClass, Section } from '../types/domain';
import type { AdminUserMembership } from '../types/domain';

const DAYS = [
  { value: 'monday', label: 'Lunes' },
  { value: 'tuesday', label: 'Martes' },
  { value: 'wednesday', label: 'Miércoles' },
  { value: 'thursday', label: 'Jueves' },
  { value: 'friday', label: 'Viernes' },
  { value: 'saturday', label: 'Sábado' },
  { value: 'sunday', label: 'Domingo' }
] as const;

const START_HOUR = 7;
const END_HOUR = 22;
const HOUR_HEIGHT = 86;

const HOUR_LABELS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => {
  const hour = START_HOUR + index;
  return `${String(hour).padStart(2, '0')}:00`;
});

const PLANNER_GRID_TEMPLATE = '96px repeat(7, minmax(140px, 1fr))';
const PLANNER_MIN_WIDTH = 96 + 7 * 160;

const CLASS_COLORS = [
  { start: '#0ea5e9', end: '#06b6d4' },
  { start: '#10b981', end: '#22c55e' },
  { start: '#8b5cf6', end: '#6366f1' },
  { start: '#f59e0b', end: '#f97316' },
  { start: '#d946ef', end: '#ec4899' },
  { start: '#f43f5e', end: '#ef4444' },
  { start: '#14b8a6', end: '#0891b2' }
] as const;

type PlannerEvent = Schedule & {
  className: string;
  courseName: string;
  classId: string;
  teacherName: string | null;
  color: { start: string; end: string };
};

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message;
    if (Array.isArray(message) && message.length > 0) {
      return String(message[0]);
    }
    if (typeof message === 'string') {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function formatSectionLabel(section: Section) {
  return section.grade?.name ? `${section.grade.name} - ${section.name}` : section.name;
}

function formatTimeLabel(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString('es-PE', {
    hour: 'numeric',
    minute: '2-digit'
  });
}

function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function getClampedRange(startTime: string, endTime: string) {
  const visibleStart = START_HOUR * 60;
  const visibleEnd = END_HOUR * 60;
  const start = Math.max(timeToMinutes(startTime), visibleStart);
  const end = Math.min(timeToMinutes(endTime), visibleEnd);

  return { start, end };
}

function getEventTop(startTime: string, endTime: string) {
  const { start } = getClampedRange(startTime, endTime);
  return ((start - START_HOUR * 60) / 60) * HOUR_HEIGHT;
}

function getEventHeight(startTime: string, endTime: string) {
  const { start, end } = getClampedRange(startTime, endTime);
  return Math.max(((end - start) / 60) * HOUR_HEIGHT, 42);
}

export function SchoolAdminClassesPage() {
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<AdminUserMembership[]>([]);
  const [scheduleMap, setScheduleMap] = useState<Record<string, Schedule[]>>({});
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [focusedClassId, setFocusedClassId] = useState('');
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [classForm, setClassForm] = useState({
    courseId: '',
    displayName: ''
  });
  const [scheduleForm, setScheduleForm] = useState({
    classId: '',
    teacherId: '',
    dayOfWeek: 'monday',
    startTime: '08:00',
    endTime: '08:45',
    room: ''
  });

  async function loadBase() {
    const [cyclesResult, coursesResult, teachersResult] = await Promise.all([
      getAcademicCycles(),
      getCourses(),
      getUsers({ role: 'teacher', status: 'active', limit: 100 })
    ]);
    setCycles(cyclesResult);
    setCourses(coursesResult.filter((course) => course.isActive));
    setTeachers(teachersResult.data);

    if (!selectedCycleId && cyclesResult[0]) {
      setSelectedCycleId(cyclesResult[0].id);
    }
  }

  async function loadSections(cycleId: string) {
    if (!cycleId) {
      setSections([]);
      setSelectedSectionId('');
      return;
    }

    const result = await getSectionsByCycle(cycleId);
    const activeSections = result.filter((section) => section.isActive);
    setSections(activeSections);

    setSelectedSectionId((current) => {
      if (current && activeSections.some((section) => section.id === current)) {
        return current;
      }
      return activeSections[0]?.id ?? '';
    });
  }

  async function loadClasses(sectionId: string) {
    if (!sectionId) {
      setClasses([]);
      setScheduleMap({});
      setFocusedClassId('');
      return;
    }

    const result = await getClasses({ sectionId, limit: 100 });
    setClasses(result.data);

    const schedules = await Promise.all(
      result.data.map(async (schoolClass) => [schoolClass.id, await getClassSchedules(schoolClass.id)] as const)
    );

    setScheduleMap(Object.fromEntries(schedules));

    setFocusedClassId((current) => {
      if (!current) {
        return '';
      }

      return result.data.some((schoolClass) => schoolClass.id === current) ? current : '';
    });
  }

  useEffect(() => {
    void loadBase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadSections(selectedCycleId);
  }, [selectedCycleId]);

  useEffect(() => {
    void loadClasses(selectedSectionId);
  }, [selectedSectionId]);

  const selectedSection = useMemo(
    () => sections.find((section) => section.id === selectedSectionId) ?? null,
    [sections, selectedSectionId]
  );

  const selectedCycle = useMemo(
    () => cycles.find((cycle) => cycle.id === selectedCycleId) ?? null,
    [cycles, selectedCycleId]
  );

  const courseNameById = useMemo(() => new Map(courses.map((course) => [course.id, course.name])), [courses]);
  const teacherNameByUserId = useMemo(
    () =>
      new Map(
        teachers.map((teacher) => [teacher.userId, `${teacher.firstName} ${teacher.lastName}`.trim()])
      ),
    [teachers]
  );

  const colorByClassId = useMemo(
    () =>
      new Map(
        classes.map((schoolClass, index) => [schoolClass.id, CLASS_COLORS[index % CLASS_COLORS.length]])
      ),
    [classes]
  );

  const plannerEvents = useMemo<PlannerEvent[]>(() => {
    return classes.flatMap((schoolClass) =>
      (scheduleMap[schoolClass.id] ?? []).map((schedule) => ({
        ...schedule,
        classId: schoolClass.id,
        className: schoolClass.displayName || schoolClass.name,
        courseName: schoolClass.courseId
          ? courseNameById.get(schoolClass.courseId) ?? schoolClass.subject ?? 'Curso'
          : schoolClass.subject ?? 'Curso',
        teacherName: schoolClass.teacherId ? teacherNameByUserId.get(schoolClass.teacherId) ?? null : null,
        color: colorByClassId.get(schoolClass.id) ?? CLASS_COLORS[0]
      }))
    );
  }, [classes, colorByClassId, courseNameById, scheduleMap, teacherNameByUserId]);

  const filteredEvents = useMemo(() => {
    if (!focusedClassId) {
      return plannerEvents;
    }

    return plannerEvents.filter((event) => event.classId === focusedClassId);
  }, [focusedClassId, plannerEvents]);

  async function handleCreateClass(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSection) {
      setError('Selecciona una sección antes de crear una clase.');
      return;
    }

    setError(null);
    setSuccessMessage(null);

    try {
      await createClass({
        cycleId: selectedSection.cycleId,
        gradeId: selectedSection.gradeId,
        sectionId: selectedSection.id,
        courseId: classForm.courseId,
        displayName: classForm.displayName.trim() || undefined
      });

      setSuccessMessage('Clase creada correctamente.');
      setClassForm({ courseId: '', displayName: '' });
      setIsClassModalOpen(false);
      await loadClasses(selectedSection.id);
    } catch (createError) {
      setError(getErrorMessage(createError, 'No se pudo crear la clase.'));
    }
  }

  function openCreateScheduleModal(classId?: string) {
    setEditingScheduleId(null);
    setScheduleError(null);
    setScheduleForm({
      classId: classId ?? focusedClassId ?? '',
      teacherId: '',
      dayOfWeek: 'monday',
      startTime: '08:00',
      endTime: '08:45',
      room: ''
    });
    setIsScheduleModalOpen(true);
  }

  function openEditScheduleModal(event: PlannerEvent) {
    setEditingScheduleId(event.id);
    setScheduleError(null);
    setScheduleForm({
      classId: event.classId,
      teacherId: classes.find((schoolClass) => schoolClass.id === event.classId)?.teacherId ?? '',
      dayOfWeek: event.dayOfWeek,
      startTime: event.startTime,
      endTime: event.endTime,
      room: event.room ?? ''
    });
    setIsScheduleModalOpen(true);
  }

  async function handleSaveSchedule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetClassId = scheduleForm.classId || focusedClassId;

    if (!targetClassId) {
      setScheduleError('Selecciona una clase antes de registrar un horario.');
      setError('Selecciona una clase antes de registrar un horario.');
      return;
    }

    if (scheduleForm.startTime >= scheduleForm.endTime) {
      setScheduleError('La hora de fin debe ser mayor que la hora de inicio.');
      return;
    }

    setError(null);
    setSuccessMessage(null);
    setScheduleError(null);

    try {
      if (scheduleForm.teacherId) {
        const targetClass = classes.find((schoolClass) => schoolClass.id === targetClassId);
        if (targetClass?.teacherId !== scheduleForm.teacherId) {
          await assignTeacher(targetClassId, scheduleForm.teacherId);
        }
      }

      if (editingScheduleId) {
        await updateSchedule(editingScheduleId, {
          dayOfWeek: scheduleForm.dayOfWeek,
          startTime: scheduleForm.startTime,
          endTime: scheduleForm.endTime,
          room: scheduleForm.room.trim() || undefined
        });
        setSuccessMessage('Horario actualizado correctamente.');
      } else {
        await setSchedule(targetClassId, {
          dayOfWeek: scheduleForm.dayOfWeek,
          startTime: scheduleForm.startTime,
          endTime: scheduleForm.endTime,
          room: scheduleForm.room.trim() || undefined
        });
        setSuccessMessage('Horario agregado correctamente.');
      }

      setEditingScheduleId(null);
      setScheduleForm({
        classId: targetClassId,
        teacherId: scheduleForm.teacherId,
        dayOfWeek: 'monday',
        startTime: '08:00',
        endTime: '08:45',
        room: ''
      });
      setIsScheduleModalOpen(false);
      await loadClasses(selectedSectionId);
    } catch (scheduleError) {
      setError(getErrorMessage(scheduleError, 'No se pudo guardar el horario.'));
    }
  }

  async function handleDeleteSchedule() {
    if (!editingScheduleId) {
      return;
    }

    setError(null);
    setSuccessMessage(null);

    try {
      await deleteSchedule(editingScheduleId);
      setSuccessMessage('Horario eliminado correctamente.');
      setEditingScheduleId(null);
      setScheduleError(null);
      setScheduleForm({
        classId: focusedClassId,
        teacherId: '',
        dayOfWeek: 'monday',
        startTime: '08:00',
        endTime: '08:45',
        room: ''
      });
      setIsScheduleModalOpen(false);
      await loadClasses(selectedSectionId);
    } catch (scheduleError) {
      setError(getErrorMessage(scheduleError, 'No se pudo eliminar el horario.'));
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader
          title="Clases"
          description="Selecciona una sección y organiza todas sus clases en una agenda semanal visual."
        >
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => openCreateScheduleModal()} disabled={!selectedSectionId || classes.length === 0}>
              Agregar horario
            </Button>
            <Button onClick={() => setIsClassModalOpen(true)} disabled={!selectedSectionId}>
              Nueva clase
            </Button>
          </div>
        </PageHeader>

        {error ? <Card className="border border-rose-200 bg-rose-50/70 p-4 text-sm text-rose-700">{error}</Card> : null}
        {successMessage ? (
          <Card className="border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-700">{successMessage}</Card>
        ) : null}

        <Card className="space-y-4 p-5">
          <div className="grid gap-3 lg:grid-cols-[260px_minmax(0,1fr)]">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Ciclo</span>
              <Select value={selectedCycleId} onChange={(event) => setSelectedCycleId(event.target.value)}>
                <option value="">Selecciona ciclo</option>
                {cycles.map((cycle) => (
                  <option key={cycle.id} value={cycle.id}>
                    {cycle.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Sección</span>
              <Select value={selectedSectionId} onChange={(event) => setSelectedSectionId(event.target.value)} disabled={!selectedCycleId}>
                <option value="">{selectedCycleId ? 'Selecciona sección' : 'Elige primero un ciclo'}</option>
                {sections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {formatSectionLabel(section)}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {selectedSection ? (
            <div className="grid gap-3 md:grid-cols-3">
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Sección activa</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{formatSectionLabel(selectedSection)}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Ciclo</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{selectedCycle?.name ?? 'Sin ciclo'}</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Bloques programados</p>
                <p className="mt-2 text-2xl font-semibold text-ink">{plannerEvents.length}</p>
              </Card>
            </div>
          ) : null}
        </Card>

        <Card className="space-y-5 p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink">Agenda semanal</h2>
              <p className="text-sm text-slate-500">
                Visualiza todas las clases de la sección y toca cualquier bloque para editar su horario.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                variant={!focusedClassId ? 'primary' : 'secondary'}
                onClick={() => setFocusedClassId('')}
                disabled={classes.length === 0}
              >
                Todas las clases
              </Button>
              {classes.map((schoolClass) => (
                <Button
                  key={schoolClass.id}
                  variant={focusedClassId === schoolClass.id ? 'primary' : 'secondary'}
                  onClick={() => setFocusedClassId(schoolClass.id)}
                >
                  {schoolClass.displayName || schoolClass.name}
                </Button>
              ))}
            </div>
          </div>

          {!selectedSectionId ? (
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
              Elige una sección para empezar a organizar sus clases.
            </div>
          ) : classes.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
              Aún no hay clases en esta sección. Crea una clase y luego agrega sus horarios.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                {classes.map((schoolClass, index) => (
                  <div key={schoolClass.id} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${CLASS_COLORS[index % CLASS_COLORS.length].start}, ${CLASS_COLORS[index % CLASS_COLORS.length].end})`
                      }}
                    />
                    <span className="font-medium text-ink">{schoolClass.displayName || schoolClass.name}</span>
                  </div>
                ))}
              </div>

              <div
                className="-mx-5 overflow-x-auto overflow-y-hidden px-5 pb-3"
                style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
              >
                <div
                  className="overflow-hidden rounded-[28px] border border-slate-200 bg-white"
                  style={{ minWidth: `${PLANNER_MIN_WIDTH}px` }}
                >
                  <div className="grid border-b border-slate-200 bg-slate-50" style={{ gridTemplateColumns: PLANNER_GRID_TEMPLATE }}>
                    <div className="px-4 py-4 text-left text-sm font-semibold text-slate-600">Hora</div>
                    {DAYS.map((day) => (
                      <div key={day.value} className="border-l border-slate-200 px-4 py-4 text-center text-sm font-semibold text-slate-600">
                        {day.label}
                      </div>
                    ))}
                  </div>

                  <div className="grid" style={{ gridTemplateColumns: '96px minmax(0, 1fr)' }}>
                    <div className="bg-slate-50">
                      {HOUR_LABELS.map((hour) => (
                        <div
                          key={hour}
                          className="border-b border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600"
                          style={{ height: `${HOUR_HEIGHT}px` }}
                        >
                          {hour}
                        </div>
                      ))}
                    </div>

                    <div className="grid" style={{ gridTemplateColumns: 'repeat(7, minmax(140px, 1fr))' }}>
                      {DAYS.map((day) => {
                        const dayEvents = filteredEvents
                          .filter((plannerEvent) => plannerEvent.dayOfWeek === day.value)
                          .sort((left, right) => timeToMinutes(left.startTime) - timeToMinutes(right.startTime));

                        return (
                          <div
                            key={day.value}
                            className="relative border-l border-slate-200"
                            style={{ height: `${HOUR_LABELS.length * HOUR_HEIGHT}px` }}
                          >
                            {HOUR_LABELS.map((hour) => (
                              <div
                                key={`${day.value}-${hour}`}
                                className="border-b border-slate-200"
                                style={{ height: `${HOUR_HEIGHT}px` }}
                              />
                            ))}

                            {dayEvents.map((plannerEvent) => (
                              <button
                                key={plannerEvent.id}
                                type="button"
                                onClick={() => openEditScheduleModal(plannerEvent)}
                                className="absolute left-2 right-2 overflow-hidden rounded-2xl px-3 py-2 text-left text-white shadow-soft transition hover:scale-[1.01]"
                                style={{
                                  background: `linear-gradient(135deg, ${plannerEvent.color.start}, ${plannerEvent.color.end})`,
                                  top: `${getEventTop(plannerEvent.startTime, plannerEvent.endTime)}px`,
                                  height: `${getEventHeight(plannerEvent.startTime, plannerEvent.endTime)}px`
                                }}
                              >
                                <p className="truncate text-sm font-semibold">{plannerEvent.courseName}</p>
                                <p className="truncate text-xs text-white/90">{plannerEvent.className}</p>
                                {plannerEvent.teacherName ? (
                                  <p className="truncate text-[11px] text-white/85">{plannerEvent.teacherName}</p>
                                ) : null}
                                <p className="mt-1 text-xs text-white/90">
                                  {formatTimeLabel(plannerEvent.startTime)} - {formatTimeLabel(plannerEvent.endTime)}
                                </p>
                                {plannerEvent.room ? <p className="truncate text-[11px] text-white/80">{plannerEvent.room}</p> : null}
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-500">
                Puedes tocar cualquier bloque del calendario para editarlo o eliminarlo.
              </p>
            </div>
          )}
        </Card>

        <Modal isOpen={isClassModalOpen} onClose={() => setIsClassModalOpen(false)} title="Nueva clase">
          <form className="space-y-4" onSubmit={(event) => void handleCreateClass(event)}>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {selectedSection ? (
                <>
                  La clase se creará en <span className="font-semibold text-ink">{formatSectionLabel(selectedSection)}</span>.
                </>
              ) : (
                'Selecciona una sección antes de crear una clase.'
              )}
            </div>

            <Select value={classForm.courseId} onChange={(event) => setClassForm((current) => ({ ...current, courseId: event.target.value }))}>
              <option value="">Selecciona curso</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </Select>

            <Input
              placeholder="Nombre visible opcional"
              value={classForm.displayName}
              onChange={(event) => setClassForm((current) => ({ ...current, displayName: event.target.value }))}
            />

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsClassModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Crear clase</Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={isScheduleModalOpen}
          onClose={() => {
            setIsScheduleModalOpen(false);
            setEditingScheduleId(null);
            setScheduleError(null);
          }}
          title={editingScheduleId ? 'Editar horario' : 'Agregar horario'}
        >
          <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => void handleSaveSchedule(event)}>
            {scheduleError ? (
              <div className="md:col-span-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {scheduleError}
              </div>
            ) : null}
            <div className="md:col-span-2">
              <Select
                value={scheduleForm.classId || focusedClassId}
                onChange={(event) => {
                  const nextClassId = event.target.value;
                  const targetClass = classes.find((schoolClass) => schoolClass.id === nextClassId);
                  setScheduleForm((current) => ({
                    ...current,
                    classId: nextClassId,
                    teacherId: targetClass?.teacherId ?? ''
                  }));
                }}
              >
                <option value="">Selecciona clase</option>
                {classes.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    {schoolClass.displayName || schoolClass.name}
                  </option>
                ))}
              </Select>
            </div>

            <div className="md:col-span-2">
              <Select
                value={scheduleForm.teacherId}
                onChange={(event) => setScheduleForm((current) => ({ ...current, teacherId: event.target.value }))}
              >
                <option value="">Sin docente asignado</option>
                {teachers.map((teacher) => (
                  <option key={teacher.membershipId} value={teacher.userId}>
                    {teacher.firstName} {teacher.lastName}
                  </option>
                ))}
              </Select>
            </div>

            <Select
              value={scheduleForm.dayOfWeek}
              onChange={(event) => setScheduleForm((current) => ({ ...current, dayOfWeek: event.target.value }))}
            >
              {DAYS.map((day) => (
                <option key={day.value} value={day.value}>
                  {day.label}
                </option>
              ))}
            </Select>

            <Input
              placeholder="Aula opcional"
              value={scheduleForm.room}
              onChange={(event) => setScheduleForm((current) => ({ ...current, room: event.target.value }))}
            />

            <Input
              type="time"
              min="07:00"
              max="22:00"
              value={scheduleForm.startTime}
              onChange={(event) => setScheduleForm((current) => ({ ...current, startTime: event.target.value }))}
            />

            <Input
              type="time"
              min="07:00"
              max="22:00"
              value={scheduleForm.endTime}
              onChange={(event) => setScheduleForm((current) => ({ ...current, endTime: event.target.value }))}
            />

            <div className="md:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {editingScheduleId ? (
                  <Button type="button" variant="secondary" onClick={() => void handleDeleteSchedule()}>
                    Eliminar horario
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setIsScheduleModalOpen(false);
                    setEditingScheduleId(null);
                    setScheduleError(null);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit">{editingScheduleId ? 'Guardar cambios' : 'Guardar horario'}</Button>
              </div>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
