import { useEffect, useMemo, useState } from 'react';
import { getMyTaskSubmission, getMyTasks, submitMyTask } from '../api/tasks.api';
import { AttachmentList } from '../components/common/attachment-preview';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Modal } from '../components/ui/modal';
import { Textarea } from '../components/ui/textarea';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
import type { StudentTask, Task, TaskSubmission } from '../types/domain';

function getTaskAttachments(task: Pick<StudentTask, 'attachments' | 'attachmentUrl' | 'attachmentName' | 'attachmentMimeType'>) {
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

const dateFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function getTaskTypeLabel(taskType: Task['taskType']) {
  switch (taskType) {
    case 'practice':
      return 'Práctica';
    case 'exam':
      return 'Examen';
    case 'project':
      return 'Proyecto';
    case 'participation':
      return 'Participación';
    case 'other':
      return 'Otro';
    default:
      return 'Tarea';
  }
}

function getTaskStatus(task: Task, submission?: TaskSubmission | null) {
  if ('myScaledScore' in task && task.myScaledScore) {
    return { label: 'Calificada', variant: 'success' as const };
  }

  if (task.submissionMode === 'teacher_only') {
    return { label: 'Registro docente', variant: 'default' as const };
  }

  if (submission?.status === 'submitted') {
    return { label: 'Entregada', variant: 'success' as const };
  }

  if (submission?.status === 'late') {
    return { label: 'Entregada tarde', variant: 'warning' as const };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueDate = new Date(task.dueDate);
  dueDate.setHours(0, 0, 0, 0);

  if (Number.isNaN(dueDate.getTime())) {
    return { label: 'Sin fecha', variant: 'default' as const };
  }

  if (dueDate.getTime() < today.getTime()) {
    return { label: 'Fecha pasada', variant: 'warning' as const };
  }

  if (dueDate.getTime() === today.getTime()) {
    return { label: 'Entrega hoy', variant: 'default' as const };
  }

  return { label: 'Activa', variant: 'success' as const };
}

export function StudentTasksPage() {
  const PAGE_SIZE = 10;
  const workspace = useStudentWorkspace();
  const [tasks, setTasks] = useState<StudentTask[]>([]);
  const [submissionsByTaskId, setSubmissionsByTaskId] = useState<Record<string, TaskSubmission | null>>({});
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [submissionContent, setSubmissionContent] = useState('');

  useEffect(() => {
    async function load() {
      const nextTasks = await getMyTasks();
      setTasks(nextTasks);

      const submissionEntries = await Promise.all(
        nextTasks
          .filter((task) => task.submissionMode === 'student_submission')
          .map(async (task) => [task.id, await getMyTaskSubmission(task.id)] as const)
      );

      setSubmissionsByTaskId(Object.fromEntries(submissionEntries));
    }

    void load();
  }, []);

  const filteredTasks = useMemo(
    () =>
      tasks.filter((task) => {
        if (workspace.selectedClassId) {
          return task.classId === workspace.selectedClassId;
        }

        if (workspace.selectedCycleId) {
          return workspace.filteredClassList.some((schoolClass) => schoolClass.id === task.classId);
        }

        return true;
      }),
    [tasks, workspace.filteredClassList, workspace.selectedClassId, workspace.selectedCycleId]
  );

  useEffect(() => {
    setPage(1);
  }, [workspace.selectedClassId, workspace.selectedCycleId, tasks.length]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / PAGE_SIZE));
  const paginatedTasks = useMemo(
    () => filteredTasks.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredTasks, page]
  );

  function openSubmissionModal(task: Task) {
    setActiveTask(task);
    setSubmissionContent(submissionsByTaskId[task.id]?.content ?? '');
    setIsModalOpen(true);
  }

  async function handleSubmitTask() {
    if (!activeTask) {
      return;
    }

    const submission = await submitMyTask(activeTask.id, {
      content: submissionContent
    });

    setSubmissionsByTaskId((current) => ({
      ...current,
      [activeTask.id]: submission
    }));
    setIsModalOpen(false);
    setActiveTask(null);
  }

  function canEditSubmission(task: StudentTask) {
    if (task.submissionMode !== 'student_submission') {
      return false;
    }

    if (task.myScaledScore) {
      return false;
    }

    return true;
  }

  return (
    <StudentPageShell
      title="Tareas"
      description="Consulta tus tareas asignadas, su tipo y la fecha límite de entrega."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <Card className="space-y-4 p-4">
        <DataTable
          emptyMessage="No tienes tareas asignadas todavía."
          rows={paginatedTasks}
          columns={[
            { key: 'title', header: 'Tarea', render: (item) => item.title },
            {
              key: 'classId',
              header: 'Curso',
              render: (item) =>
                workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
                workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
                'Sin curso'
            },
            { key: 'taskType', header: 'Tipo', render: (item) => <Badge>{getTaskTypeLabel(item.taskType)}</Badge> },
            { key: 'dueDate', header: 'Entrega', render: (item) => formatDate(item.dueDate) },
            {
              key: 'status',
              header: 'Estado',
              render: (item) => {
                const status = getTaskStatus(item, submissionsByTaskId[item.id]);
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
            },
            {
              key: 'actions',
              header: 'Acciones',
              render: (item) =>
                canEditSubmission(item) ? (
                  <Button variant="secondary" onClick={() => openSubmissionModal(item)}>
                    {submissionsByTaskId[item.id] ? 'Editar entrega' : 'Entregar'}
                  </Button>
                ) : item.submissionMode === 'student_submission' && item.myScaledScore ? (
                  <span className="text-slate-400">Entrega cerrada</span>
                ) : (
                  <span className="text-slate-400">Sin entrega</span>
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setActiveTask(null);
        }}
        title={activeTask ? `Entregar: ${activeTask.title}` : 'Entregar actividad'}
      >
        {activeTask ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              Fecha límite: <span className="font-semibold text-ink">{formatDate(activeTask.dueDate)}</span>
            </div>
            {getTaskAttachments(activeTask).length ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="mb-2">Material adjunto:</p>
                <AttachmentList attachments={getTaskAttachments(activeTask)} />
              </div>
            ) : null}
            <Textarea
              className="min-h-36"
              placeholder="Escribe tu entrega, observaciones o resumen del trabajo realizado."
              value={submissionContent}
              onChange={(event) => setSubmissionContent(event.target.value)}
            />
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={() => void handleSubmitTask()}>
                Guardar entrega
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </StudentPageShell>
  );
}
