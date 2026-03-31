import { useEffect, useMemo, useState } from 'react';
import { getChildrenTasks } from '../api/tasks.api';
import { AttachmentList } from '../components/common/attachment-preview';
import { FamilyPageShell } from '../components/family/family-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { useFamilyWorkspace } from '../hooks/useFamilyWorkspace';
import type { ParentTask, Task } from '../types/domain';

function getTaskAttachments(task: Pick<ParentTask, 'attachments' | 'attachmentUrl' | 'attachmentName' | 'attachmentMimeType'>) {
  if (task.attachments?.length) {
    return task.attachments;
  }

  if (task.attachmentUrl) {
    return [
      {
        url: task.attachmentUrl,
        key: task.attachmentUrl,
        name: task.attachmentName || 'Adjunto',
        mimeType: task.attachmentMimeType,
        provider: 'local' as const
      }
    ];
  }

  return [];
}

const dateFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function getTaskTypeLabel(taskType: Task['taskType']) {
  switch (taskType) {
    case 'practice': return 'Práctica';
    case 'exam': return 'Examen';
    case 'project': return 'Proyecto';
    case 'participation': return 'Participación';
    case 'other': return 'Otro';
    default: return 'Tarea';
  }
}

function getTaskStatus(task: ParentTask) {
  if (task.myScaledScore) {
    return { label: 'Calificada', variant: 'success' as const };
  }

  if (task.submissionMode === 'teacher_only') {
    return { label: 'Registro docente', variant: 'default' as const };
  }

  if (task.submissionStatus === 'submitted') {
    return { label: 'Entregada', variant: 'success' as const };
  }

  if (task.submissionStatus === 'late') {
    return { label: 'Entregada tarde', variant: 'warning' as const };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(task.dueDate);
  dueDate.setHours(0, 0, 0, 0);

  if (Number.isNaN(dueDate.getTime())) return { label: 'Sin fecha', variant: 'default' as const };
  if (dueDate.getTime() < today.getTime()) return { label: 'Fecha pasada', variant: 'warning' as const };
  if (dueDate.getTime() === today.getTime()) return { label: 'Entrega hoy', variant: 'default' as const };
  return { label: 'Activa', variant: 'success' as const };
}

export function FamilyTasksPage() {
  const PAGE_SIZE = 10;
  const workspace = useFamilyWorkspace();
  const [tasks, setTasks] = useState<ParentTask[]>([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    void getChildrenTasks().then(setTasks);
  }, []);

  const visibleClassIds = useMemo(
    () => new Set((workspace.selectedClassId ? [workspace.selectedClassId] : workspace.filteredClassList.map((item) => item.id))),
    [workspace.filteredClassList, workspace.selectedClassId]
  );

  const filteredTasks = useMemo(() => {
    const childClassIds = workspace.selectedChild?.classIds ?? [];
    return tasks.filter((item) => {
      if (workspace.selectedChild && childClassIds.length > 0 && !childClassIds.includes(item.classId)) return false;
      if (workspace.selectedClassId || workspace.selectedCycleId || workspace.selectedChildId) {
        return visibleClassIds.has(item.classId);
      }
      return true;
    });
  }, [
    tasks,
    visibleClassIds,
    workspace.selectedChild,
    workspace.selectedChildId,
    workspace.selectedClassId,
    workspace.selectedCycleId
  ]);

  useEffect(() => {
    setPage(1);
  }, [workspace.selectedChildId, workspace.selectedCycleId, workspace.selectedClassId, tasks.length]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const paginatedTasks = useMemo(
    () => filteredTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredTasks, page]
  );

  return (
    <FamilyPageShell
      title="Tareas"
      description="Consulta las actividades asignadas y sus fechas de entrega."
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
      <Card className="space-y-4 p-4">
        <DataTable
          emptyMessage="No hay tareas visibles para este contexto."
          rows={paginatedTasks}
          columns={[
            {
              key: 'student',
              header: 'Alumno',
              render: (item) => `${item.studentFirstName} ${item.studentLastName}`
            },
            { key: 'title', header: 'Tarea', render: (item) => item.title },
            {
              key: 'classId',
              header: 'Curso',
              render: (item) => workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName || workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name || 'Sin curso'
            },
            { key: 'taskType', header: 'Tipo', render: (item) => <Badge>{getTaskTypeLabel(item.taskType)}</Badge> },
            { key: 'dueDate', header: 'Entrega', render: (item) => formatDate(item.dueDate) },
            {
              key: 'status',
              header: 'Estado',
              render: (item) => {
                const status = getTaskStatus(item);
                return <Badge variant={status.variant}>{status.label}</Badge>;
              }
            },
            {
              key: 'grade',
              header: 'Nota',
              render: (item) =>
                item.myScaledScore ? (
                  <div className="space-y-1">
                    <Badge variant="success">{item.myScaledScore}</Badge>
                    <p className="text-xs text-slate-500">
                      {item.myRawScore ?? item.myScaledScore}
                      {item.myGradedAt ? ` · ${formatDate(item.myGradedAt)}` : ''}
                    </p>
                  </div>
                ) : (
                  <span className="text-slate-400">Pendiente</span>
                )
            },
            {
              key: 'description',
              header: 'Detalle',
              render: (item) => (
                <div className="space-y-2">
                  <p>{item.description || 'Sin detalle'}</p>
                  {item.myFeedback ? (
                    <div className="rounded-2xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">Observación del docente</p>
                      <p className="mt-1">{item.myFeedback}</p>
                    </div>
                  ) : null}
                  <AttachmentList attachments={getTaskAttachments(item)} />
                </div>
              )
            }
          ]}
        />

        <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Página <span className="font-semibold text-ink">{page}</span> de <span className="font-semibold text-ink">{totalPages}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>
              Anterior
            </Button>
            <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>
              Siguiente
            </Button>
          </div>
          <p>
            Total: <span className="font-semibold text-ink">{filteredTasks.length}</span>
          </p>
        </div>
      </Card>
    </FamilyPageShell>
  );
}
