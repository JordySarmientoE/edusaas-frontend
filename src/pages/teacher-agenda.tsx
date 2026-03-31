import { useEffect, useMemo, useState } from 'react';
import { getClassSchedules } from '../api/classes.api';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { Schedule } from '../types/domain';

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
const PLANNER_GRID_TEMPLATE = '96px repeat(7, minmax(140px, 1fr))';
const PLANNER_MIN_WIDTH = 96 + 7 * 160;

const HOUR_LABELS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, index) => {
  const hour = START_HOUR + index;
  return `${String(hour).padStart(2, '0')}:00`;
});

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
  color: { start: string; end: string };
};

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

export function TeacherAgendaPage() {
  const workspace = useTeacherWorkspace();
  const [scheduleMap, setScheduleMap] = useState<Record<string, Schedule[]>>({});

  useEffect(() => {
    async function loadSchedules() {
      if (workspace.classList.length === 0) {
        setScheduleMap({});
        return;
      }

      const schedules = await Promise.all(
        workspace.classList.map(async (schoolClass) => [schoolClass.id, await getClassSchedules(schoolClass.id)] as const)
      );

      setScheduleMap(Object.fromEntries(schedules));
    }

    void loadSchedules();
  }, [workspace.classList]);

  const summary = useMemo(
    () => ({
      totalClasses: workspace.filteredClassList.length,
      activeClass: workspace.selectedClass?.displayName || workspace.selectedClass?.name || 'Todas las clases'
    }),
    [workspace.filteredClassList.length, workspace.selectedClass]
  );

  const colorByClassId = useMemo(
    () =>
      new Map(
        workspace.filteredClassList.map((schoolClass, index) => [schoolClass.id, CLASS_COLORS[index % CLASS_COLORS.length]])
      ),
    [workspace.filteredClassList]
  );

  const plannerEvents = useMemo<PlannerEvent[]>(
    () =>
      workspace.filteredClassList.flatMap((schoolClass) =>
        (scheduleMap[schoolClass.id] ?? []).map((schedule) => ({
          ...schedule,
          className: schoolClass.displayName || schoolClass.name,
          courseName: schoolClass.subject || schoolClass.name,
          color: colorByClassId.get(schoolClass.id) ?? CLASS_COLORS[0]
        }))
      ),
    [colorByClassId, scheduleMap, workspace.filteredClassList]
  );

  const filteredEvents = useMemo(() => {
    if (!workspace.selectedClassId) {
      return plannerEvents;
    }

    return plannerEvents.filter((event) => event.classId === workspace.selectedClassId);
  }, [plannerEvents, workspace.selectedClassId]);

  return (
    <TeacherPageShell
      title="Agenda docente"
      description="Visualiza todos tus cursos en una agenda semanal y cambia el foco entre clases cuando lo necesites."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <Card className="grid gap-4 md:grid-cols-3 p-5">
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Clases asignadas</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{summary.totalClasses}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Filtro activo</p>
          <p className="mt-3 text-2xl font-semibold text-ink">{summary.activeClass}</p>
        </div>
        <div className="rounded-3xl bg-slate-50 p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Bloques programados</p>
          <p className="mt-3 text-3xl font-semibold text-ink">{filteredEvents.length}</p>
        </div>
      </Card>

      <Card className="space-y-5 p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Agenda semanal</h2>
            <p className="text-sm text-slate-500">
              Revisa todos los bloques de tus cursos y usa los filtros para enfocarte en una clase concreta.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={!workspace.selectedClassId ? 'primary' : 'secondary'}
              onClick={() => workspace.setSelectedClassId('')}
              disabled={workspace.filteredClassList.length === 0}
            >
              Todas las clases
            </Button>
            {workspace.filteredClassList.map((schoolClass) => (
              <Button
                key={schoolClass.id}
                variant={workspace.selectedClassId === schoolClass.id ? 'primary' : 'secondary'}
                onClick={() => workspace.setSelectedClassId(schoolClass.id)}
              >
                {schoolClass.displayName || schoolClass.name}
              </Button>
            ))}
          </div>
        </div>

        {workspace.filteredClassList.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
            No tienes clases asignadas todavía.
          </div>
        ) : plannerEvents.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
            Tus clases todavía no tienen horarios configurados.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              {workspace.filteredClassList.map((schoolClass, index) => (
                <div
                  key={schoolClass.id}
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600"
                >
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
                    <div
                      key={day.value}
                      className="border-l border-slate-200 px-4 py-4 text-center text-sm font-semibold text-slate-600"
                    >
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
                            <div
                              key={plannerEvent.id}
                              className="absolute left-2 right-2 overflow-hidden rounded-2xl px-3 py-2 text-left text-white shadow-soft"
                              style={{
                                background: `linear-gradient(135deg, ${plannerEvent.color.start}, ${plannerEvent.color.end})`,
                                top: `${getEventTop(plannerEvent.startTime, plannerEvent.endTime)}px`,
                                height: `${getEventHeight(plannerEvent.startTime, plannerEvent.endTime)}px`
                              }}
                            >
                              <p className="truncate text-sm font-semibold">{plannerEvent.courseName}</p>
                              <p className="truncate text-xs text-white/90">{plannerEvent.className}</p>
                              <p className="mt-1 text-xs text-white/90">
                                {formatTimeLabel(plannerEvent.startTime)} - {formatTimeLabel(plannerEvent.endTime)}
                              </p>
                              {plannerEvent.room ? (
                                <p className="truncate text-[11px] text-white/80">{plannerEvent.room}</p>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </TeacherPageShell>
  );
}
