import { FormEvent, useEffect, useState } from 'react';
import axios from 'axios';
import {
  createTask,
  deleteTask,
  getTaskGradebook,
  getTasksByClass,
  saveTaskGradebook,
  updateTask
} from '../api/tasks.api';
import { AttachmentList } from '../components/common/attachment-preview';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Select } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { FileAttachment, Task, TaskGradebook } from '../types/domain';

function getTaskAttachments(task: Pick<Task, 'attachments' | 'attachmentUrl' | 'attachmentName' | 'attachmentMimeType'>) {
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

function getSubmissionModeLabel(mode: Task['submissionMode']) {
  return mode === 'teacher_only' ? 'Solo docente' : 'Entrega alumno';
}

function getSubmissionStatusLabel(status: TaskGradebook['students'][number]['submissionStatus']) {
  switch (status) {
    case 'submitted':
      return { label: 'Entregada', variant: 'success' as const };
    case 'late':
      return { label: 'Tarde', variant: 'warning' as const };
    default:
      return { label: 'Pendiente', variant: 'default' as const };
  }
}

function getDefaultSubmissionMode(taskType: Task['taskType']): Task['submissionMode'] {
  return taskType === 'exam' || taskType === 'participation' ? 'teacher_only' : 'student_submission';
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
    case 'homework':
    default:
      return 'Tarea';
  }
}

function formatDisplayDate(value: string) {
  if (!value) {
    return '-';
  }

  const normalized = value.includes('T') ? value : `${value}T00:00:00`;
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function formatDisplayDateTime(value: string | null) {
  if (!value) {
    return 'Sin entrega';
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function getRequestErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message =
      (error.response?.data as { message?: string | string[] } | undefined)?.message;

    if (Array.isArray(message)) {
      return message[0] ?? fallback;
    }

    if (typeof message === 'string' && message.trim()) {
      return message;
    }
  }

  return fallback;
}

export function TeacherTasksPage() {
  const workspace = useTeacherWorkspace();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isGradebookOpen, setIsGradebookOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    taskType: 'homework' as Task['taskType'],
    submissionMode: 'student_submission' as Task['submissionMode'],
    affectsGrade: true,
    maxScore: '20',
    dueDate: ''
  });
  const [formFiles, setFormFiles] = useState<File[]>([]);
  const [currentAttachments, setCurrentAttachments] = useState<FileAttachment[]>([]);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [activeTask, setActiveTask] = useState<TaskGradebook | null>(null);
  const [isSavingGrades, setIsSavingGrades] = useState(false);
  const [actionError, setActionError] = useState('');
  const [gradebookError, setGradebookError] = useState('');

  function getTaskStatus(task: Task) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDate = new Date(`${task.dueDate}T00:00:00`);

    if (dueDate.getTime() < today.getTime()) {
      return { label: task.submissionMode === 'teacher_only' ? 'Pendiente de calificar' : 'Vencida', variant: 'warning' as const };
    }

    if (dueDate.getTime() === today.getTime()) {
      return { label: 'Entrega hoy', variant: 'default' as const };
    }

    return { label: 'Activa', variant: 'success' as const };
  }

  async function loadTasks(classId = workspace.selectedClassId, nextPage = page) {
    if (!classId) {
      setTasks([]);
      setPage(1);
      setTotal(0);
      setTotalPages(1);
      return;
    }

    const result = await getTasksByClass(classId, {
      page: nextPage,
      limit: 8
    });
    setTasks(result.data);
    setPage(result.page);
    setTotal(result.total);
    setTotalPages(result.totalPages);
  }

  useEffect(() => {
    void loadTasks(workspace.selectedClassId, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.selectedClassId]);

  async function handleCreateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace.selectedClassId) return;
    setActionError('');

    if (editingTaskId) {
      await updateTask(editingTaskId, {
        ...form,
        maxScore: form.maxScore.trim() === '' ? null : Number(form.maxScore),
        files: formFiles,
        keepAttachmentKeys: currentAttachments.map((attachment) => attachment.key)
      });
    } else {
      await createTask({
        classId: workspace.selectedClassId,
        ...form,
        maxScore: form.maxScore.trim() === '' ? null : Number(form.maxScore),
        files: formFiles
      });
    }

    setForm({ title: '', description: '', taskType: 'homework', submissionMode: 'student_submission', affectsGrade: true, maxScore: '20', dueDate: '' });
    setFormFiles([]);
    setCurrentAttachments([]);
    setEditingTaskId(null);
    setIsModalOpen(false);
    await loadTasks(workspace.selectedClassId, 1);
  }

  function openCreateModal() {
    setEditingTaskId(null);
    setForm({ title: '', description: '', taskType: 'homework', submissionMode: 'student_submission', affectsGrade: true, maxScore: '20', dueDate: '' });
    setFormFiles([]);
    setCurrentAttachments([]);
    setIsModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTaskId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      taskType: task.taskType,
      submissionMode: task.submissionMode,
      affectsGrade: task.affectsGrade,
      maxScore: task.maxScore === null ? '' : String(task.maxScore),
      dueDate: task.dueDate
    });
    setFormFiles([]);
    setCurrentAttachments(getTaskAttachments(task));
    setIsModalOpen(true);
  }

  function removeCurrentAttachment(key: string) {
    setCurrentAttachments((current) => current.filter((attachment) => attachment.key !== key));
  }

  async function handleDeleteTask(task: Task) {
    setActionError('');
    try {
      await deleteTask(task.id);
      const nextPage = tasks.length === 1 && page > 1 ? page - 1 : page;
      await loadTasks(workspace.selectedClassId, nextPage);
    } catch {
      setActionError('No se pudo eliminar la tarea.');
    }
  }

  async function openGradebook(task: Task) {
    setActionError('');
    setGradebookError('');
    const gradebook = await getTaskGradebook(task.id);
    setActiveTask(gradebook);
    setIsGradebookOpen(true);
  }

  function updateStudentGrade(
    studentId: string,
    field: 'rawScore' | 'feedback',
    value: string
  ) {
    setActiveTask((current) => {
      if (!current) {
        return current;
      }

      return {
        ...current,
        students: current.students.map((student) =>
          student.studentId === studentId
            ? {
                ...student,
                rawScore: field === 'rawScore' ? (value === '' ? null : Number(value)) : student.rawScore,
                feedback: field === 'feedback' ? value : student.feedback
              }
            : student
        )
      };
    });
  }

  async function handleSaveGrades() {
    if (!activeTask) {
      return;
    }
    setGradebookError('');

    const invalidGrade = activeTask.students.find((student) => {
      if (student.rawScore === null || Number.isNaN(student.rawScore)) {
        return false;
      }

      if (student.rawScore < 0) {
        return true;
      }

      if (activeTask.task.maxScore !== null && student.rawScore > Number(activeTask.task.maxScore)) {
        return true;
      }

      return false;
    });

    if (invalidGrade) {
      const studentName = `${invalidGrade.firstName} ${invalidGrade.lastName}`.trim();
      const maxLabel =
        activeTask.task.maxScore !== null
          ? ` entre 0 y ${activeTask.task.maxScore}`
          : ' mayor o igual a 0';

      setGradebookError(`La nota de ${studentName} debe estar${maxLabel}.`);
      return;
    }

    const grades = activeTask.students
      .filter((student) => student.rawScore !== null && !Number.isNaN(student.rawScore))
      .map((student) => ({
        studentId: student.studentId,
        rawScore: Number(student.rawScore),
        feedback: student.feedback ?? ''
      }));

    if (grades.length === 0) {
      return;
    }

    setIsSavingGrades(true);
    try {
      await saveTaskGradebook(activeTask.task.id, { grades });
      const refreshed = await getTaskGradebook(activeTask.task.id);
      setActiveTask(refreshed);
      setGradebookError('');
    } catch (error) {
      setGradebookError(getRequestErrorMessage(error, 'No se pudieron guardar las calificaciones.'));
    } finally {
      setIsSavingGrades(false);
    }
  }

  return (
    <TeacherPageShell
      title="Tareas"
      description="Publica actividades de la clase activa y revisa lo ya programado."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
      actions={<Button onClick={openCreateModal} disabled={!workspace.selectedClassId}>Nueva actividad</Button>}
    >
      {actionError ? (
        <Card className="border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-700">
          {actionError}
        </Card>
      ) : null}

      <Card className="space-y-4 p-4">
        <DataTable
          emptyMessage="No hay tareas para la clase seleccionada."
          rows={tasks}
          columns={[
            { key: 'title', header: 'Tarea', render: (item) => item.title },
            {
              key: 'submissionMode',
              header: 'Modalidad',
              render: (item) => <Badge variant={item.submissionMode === 'teacher_only' ? 'warning' : 'default'}>{getSubmissionModeLabel(item.submissionMode)}</Badge>
            },
            {
              key: 'taskType',
              header: 'Tipo',
              render: (item) => <Badge>{getTaskTypeLabel(item.taskType)}</Badge>
            },
            {
              key: 'maxScore',
              header: 'Puntaje',
              render: (item) => (item.affectsGrade ? item.maxScore ?? '-' : 'No califica')
            },
            { key: 'dueDate', header: 'Entrega', render: (item) => formatDisplayDate(item.dueDate) },
            {
              key: 'createdAt',
              header: 'Registro',
              render: (item) => formatDisplayDate(item.createdAt)
            },
            {
              key: 'status',
              header: 'Estado',
              render: (item) => {
                const status = getTaskStatus(item);
                return <Badge variant={status.variant}>{status.label}</Badge>;
              }
            },
            {
              key: 'description',
              header: 'Detalle',
              render: (item) => (
                <div className="max-w-md space-y-2">
                  <p className="whitespace-pre-wrap">{item.description}</p>
                  <AttachmentList attachments={getTaskAttachments(item)} />
                </div>
              )
            },
            {
              key: 'actions',
              header: 'Acciones',
              render: (item) => (
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => void openGradebook(item)}>
                    {item.submissionMode === 'teacher_only' ? 'Calificar' : 'Revisar / calificar'}
                  </Button>
                  <Button variant="secondary" onClick={() => openEditModal(item)}>
                    Editar
                  </Button>
                  <Button variant="secondary" onClick={() => void handleDeleteTask(item)}>
                    Eliminar
                  </Button>
                </div>
              )
            }
          ]}
        />

        <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Página <span className="font-semibold text-ink">{page}</span> de{' '}
            <span className="font-semibold text-ink">{Math.max(totalPages, 1)}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => void loadTasks(workspace.selectedClassId, page - 1)}>
              Anterior
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => void loadTasks(workspace.selectedClassId, page + 1)}
            >
              Siguiente
            </Button>
          </div>
          <p>
            Total: <span className="font-semibold text-ink">{total}</span>
          </p>
        </div>
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTaskId(null);
          setFormFiles([]);
          setCurrentAttachments([]);
        }}
        title={editingTaskId ? 'Editar actividad' : 'Nueva actividad'}
      >
        <form className="space-y-4" onSubmit={(event) => void handleCreateTask(event)}>
          <Input placeholder="Título" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} />
          <Textarea
            placeholder="Describe con detalle qué se requiere, criterios, materiales o instrucciones de entrega."
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          />
          <Select
            value={form.taskType}
            onChange={(event) =>
              setForm((current) => {
                const nextTaskType = event.target.value as Task['taskType'];
                return {
                  ...current,
                  taskType: nextTaskType,
                  submissionMode: getDefaultSubmissionMode(nextTaskType)
                };
              })
            }
          >
            <option value="homework">Tarea</option>
            <option value="practice">Práctica</option>
            <option value="exam">Examen</option>
            <option value="project">Proyecto</option>
            <option value="participation">Participación</option>
            <option value="other">Otro</option>
          </Select>
          <Select
            value={form.submissionMode}
            onChange={(event) => setForm((current) => ({ ...current, submissionMode: event.target.value as Task['submissionMode'] }))}
          >
            <option value="student_submission">Entrega del alumno</option>
            <option value="teacher_only">Registro directo del docente</option>
          </Select>
          <label className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.affectsGrade}
              onChange={(event) => setForm((current) => ({ ...current, affectsGrade: event.target.checked }))}
            />
            Esta actividad impacta en notas
          </label>
          <Input
            type="number"
            min="0"
            step="0.1"
            placeholder="Puntaje máximo"
            value={form.maxScore}
            onChange={(event) => setForm((current) => ({ ...current, maxScore: event.target.value }))}
          />
          <Input type="date" value={form.dueDate} onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))} />
          <div className="space-y-2">
            <label className="text-sm font-medium text-ink">Adjunto opcional</label>
            <input
              type="file"
              multiple
              onChange={(event) => setFormFiles(Array.from(event.target.files ?? []))}
              className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
            />
            {currentAttachments.length ? (
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Adjuntos actuales:</p>
                <div className="space-y-2">
                  {currentAttachments.map((attachment) => (
                    <div
                      key={attachment.key}
                      className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-medium text-ink">{attachment.name}</p>
                        <p className="text-xs text-slate-400">{attachment.mimeType || 'Archivo adjunto'}</p>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-9 px-3 text-xs"
                        onClick={() => removeCurrentAttachment(attachment.key)}
                      >
                        Quitar
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {formFiles.length ? (
              <div className="space-y-1">
                <p className="text-sm text-slate-500">Archivos nuevos:</p>
                {formFiles.map((file) => (
                  <p key={file.name} className="text-sm text-slate-500">
                    {file.name}
                  </p>
                ))}
              </div>
            ) : null}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
            {form.submissionMode === 'teacher_only'
              ? 'El docente registrará la nota directamente, sin entrega del alumno. Ideal para exámenes presenciales, participación o exposiciones.'
              : 'El flujo quedará listo para entrega del alumno y revisión docente. Mientras tanto, puedes seguir calificando desde la lista de estudiantes.'}
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!workspace.selectedClassId}>
              {editingTaskId ? 'Guardar cambios' : 'Publicar actividad'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isGradebookOpen}
        onClose={() => {
          setIsGradebookOpen(false);
          setGradebookError('');
        }}
        title={activeTask ? `Calificar: ${activeTask.task.title}` : 'Calificar tarea'}
        className="max-w-6xl"
      >
        {activeTask ? (
          <div className="space-y-5">
            <div className="grid gap-4 rounded-[24px] border border-slate-200 bg-slate-50 p-4 md:grid-cols-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Entrega</p>
                <p className="mt-2 text-lg font-semibold text-ink">{formatDisplayDate(activeTask.task.dueDate)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Clase</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {workspace.classList.find((item) => item.id === activeTask.task.classId)?.displayName ||
                    workspace.classList.find((item) => item.id === activeTask.task.classId)?.name ||
                    'Clase no disponible'}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Modalidad</p>
                <p className="mt-2 text-lg font-semibold text-ink">{getSubmissionModeLabel(activeTask.task.submissionMode)}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Puntaje máximo</p>
                <p className="mt-2 text-lg font-semibold text-ink">
                  {activeTask.task.affectsGrade ? activeTask.task.maxScore ?? '-' : 'No califica'}
                </p>
              </div>
            </div>
            {getTaskAttachments(activeTask.task).length ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <p className="mb-2">Adjuntos de la actividad:</p>
                <AttachmentList attachments={getTaskAttachments(activeTask.task)} />
              </div>
            ) : null}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {activeTask.task.submissionMode === 'teacher_only'
                ? 'Esta actividad se califica directamente por el docente; no requiere entrega del alumno.'
                : 'Esta actividad tiene entrega del alumno. Aquí puedes revisar lo enviado y luego registrar la calificación.'}
            </div>
            {gradebookError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {gradebookError}
              </div>
            ) : null}

            <div className="rounded-[28px] border border-white/70 bg-white/90 shadow-soft">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Alumno</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Correo</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Entrega</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Lo enviado</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Nota</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Escala</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Observación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeTask.students.map((student) => (
                      <tr key={student.studentId} className="align-top">
                        <td className="px-4 py-4 text-sm text-slate-700">
                          <p className="font-semibold text-ink">{student.firstName} {student.lastName}</p>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">{student.email}</td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          {activeTask.task.submissionMode === 'teacher_only' ? (
                            <span className="text-slate-400">No aplica</span>
                          ) : (
                            <div className="space-y-1">
                              {(() => {
                                const status = getSubmissionStatusLabel(student.submissionStatus);
                                return <Badge variant={status.variant}>{status.label}</Badge>;
                              })()}
                              <p className="text-xs text-slate-500">{formatDisplayDateTime(student.submittedAt)}</p>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          {activeTask.task.submissionMode === 'teacher_only' ? (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-400">
                              Sin entrega
                            </div>
                          ) : student.submissionContent ? (
                            <div className="min-w-[260px] max-w-lg rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{student.submissionContent}</p>
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-slate-400">
                              El estudiante no adjuntó contenido.
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          <Input
                            type="number"
                            min="0"
                            max={activeTask.task.maxScore ?? undefined}
                            step="0.1"
                            value={student.rawScore ?? ''}
                            onChange={(event) => updateStudentGrade(student.studentId, 'rawScore', event.target.value)}
                          />
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          {student.scaledScore ? <Badge>{student.scaledScore}</Badge> : <span className="text-slate-400">Pendiente</span>}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          <Textarea
                            className="min-h-24"
                            placeholder="Comentario opcional"
                            value={student.feedback ?? ''}
                            onChange={(event) => updateStudentGrade(student.studentId, 'feedback', event.target.value)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between sm:items-center">
              <p className="text-sm text-slate-500">
                Puedes cargar varias calificaciones y guardarlas en un solo paso.
              </p>
              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <Button type="button" variant="secondary" onClick={() => setIsGradebookOpen(false)}>
                  Cerrar
                </Button>
                <Button type="button" onClick={() => void handleSaveGrades()} disabled={isSavingGrades}>
                  {isSavingGrades ? 'Guardando...' : 'Guardar calificaciones'}
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </TeacherPageShell>
  );
}
