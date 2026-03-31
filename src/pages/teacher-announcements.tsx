import { FormEvent, useEffect, useState } from 'react';
import {
  createAnnouncementComment,
  createAnnouncement,
  deleteAnnouncementComment,
  deleteAnnouncement,
  getAnnouncementComments,
  getAnnouncementsByClass,
  updateAnnouncementComment,
  updateAnnouncement
} from '../api/announcements.api';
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
import { useAuth } from '../hooks/useAuth';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { Announcement, AnnouncementComment, FileAttachment } from '../types/domain';

function getAnnouncementAttachments(
  item: Pick<Announcement, 'attachments' | 'attachmentUrl' | 'attachmentName' | 'attachmentMimeType'>
) {
  if (item.attachments?.length) {
    return item.attachments;
  }

  if (item.attachmentUrl) {
    return [
      {
        url: item.attachmentUrl,
        key: item.attachmentUrl,
        name: item.attachmentName || 'Adjunto',
        mimeType: item.attachmentMimeType,
        provider: 'local' as const
      }
    ];
  }

  return [];
}

const PAGE_SIZE = 8;

function getAnnouncementTypeLabel(type: Announcement['type']) {
  switch (type) {
    case 'reminder':
      return 'Recordatorio';
    case 'material':
      return 'Material';
    case 'link':
      return 'Enlace';
    case 'announcement':
    default:
      return 'Aviso';
  }
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function TeacherAnnouncementsPage() {
  const { user } = useAuth();
  const workspace = useTeacherWorkspace();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [editingAnnouncementId, setEditingAnnouncementId] = useState<string | null>(null);
  const [activeAnnouncement, setActiveAnnouncement] = useState<Announcement | null>(null);
  const [comments, setComments] = useState<AnnouncementComment[]>([]);
  const [commentMessage, setCommentMessage] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentMessage, setEditingCommentMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [form, setForm] = useState({
    title: '',
    message: '',
    type: 'announcement' as Announcement['type'],
    linkUrl: ''
  });
  const [formFiles, setFormFiles] = useState<File[]>([]);
  const [currentAttachments, setCurrentAttachments] = useState<FileAttachment[]>([]);

  async function loadAnnouncements(classId = workspace.selectedClassId, nextPage = page) {
    if (!classId) {
      setAnnouncements([]);
      setPage(1);
      setTotal(0);
      setTotalPages(1);
      return;
    }

    const result = await getAnnouncementsByClass(classId, {
      page: nextPage,
      limit: PAGE_SIZE
    });
    setAnnouncements(result.data);
    setPage(result.page);
    setTotal(result.total);
    setTotalPages(result.totalPages);
  }

  async function openDetailModal(item: Announcement) {
    setActiveAnnouncement(item);
    setCommentMessage('');
    setComments(await getAnnouncementComments(item.id));
    setIsDetailOpen(true);
  }

  useEffect(() => {
    void loadAnnouncements(workspace.selectedClassId, 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.selectedClassId]);

  function openCreateModal() {
    setEditingAnnouncementId(null);
    setForm({
      title: '',
      message: '',
      type: 'announcement',
      linkUrl: ''
    });
    setFormFiles([]);
    setCurrentAttachments([]);
    setIsModalOpen(true);
  }

  function openEditModal(item: Announcement) {
    setEditingAnnouncementId(item.id);
    setForm({
      title: item.title,
      message: item.message,
      type: item.type,
      linkUrl: item.linkUrl ?? ''
    });
    setFormFiles([]);
    setCurrentAttachments(getAnnouncementAttachments(item));
    setIsModalOpen(true);
  }

  function removeCurrentAttachment(key: string) {
    setCurrentAttachments((current) => current.filter((attachment) => attachment.key !== key));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace.selectedClassId) {
      return;
    }

    setActionError('');

    if (editingAnnouncementId) {
      await updateAnnouncement(editingAnnouncementId, {
        classId: workspace.selectedClassId,
        title: form.title,
        message: form.message,
        type: form.type,
        linkUrl: form.linkUrl.trim() || null,
        files: formFiles,
        keepAttachmentKeys: currentAttachments.map((attachment) => attachment.key)
      });
    } else {
      await createAnnouncement({
        classId: workspace.selectedClassId,
        title: form.title,
        message: form.message,
        type: form.type,
        linkUrl: form.linkUrl.trim() || null,
        files: formFiles
      });
    }

    setIsModalOpen(false);
    setEditingAnnouncementId(null);
    setForm({
      title: '',
      message: '',
      type: 'announcement',
      linkUrl: ''
    });
    setFormFiles([]);
    setCurrentAttachments([]);
    await loadAnnouncements(workspace.selectedClassId, 1);
  }

  async function handleDelete(item: Announcement) {
    setActionError('');
    try {
      await deleteAnnouncement(item.id);
      const nextPage = announcements.length === 1 && page > 1 ? page - 1 : page;
      await loadAnnouncements(workspace.selectedClassId, nextPage);
    } catch {
      setActionError('No se pudo eliminar el aviso.');
    }
  }

  async function handleCreateComment() {
    if (!activeAnnouncement || !commentMessage.trim()) {
      return;
    }

    const created = await createAnnouncementComment(activeAnnouncement.id, {
      message: commentMessage
    });
    setComments((current) => [...current, created]);
    setCommentMessage('');
  }

  function openCommentEditor(comment: AnnouncementComment) {
    setEditingCommentId(comment.id);
    setEditingCommentMessage(comment.message);
  }

  async function handleUpdateComment() {
    if (!editingCommentId || !editingCommentMessage.trim()) {
      return;
    }

    const updated = await updateAnnouncementComment(editingCommentId, {
      message: editingCommentMessage
    });

    setComments((current) => current.map((comment) => (comment.id === updated.id ? updated : comment)));
    setEditingCommentId(null);
    setEditingCommentMessage('');
  }

  async function handleDeleteComment(commentId: string) {
    await deleteAnnouncementComment(commentId);
    setComments((current) => current.filter((comment) => comment.id !== commentId));
    if (editingCommentId === commentId) {
      setEditingCommentId(null);
      setEditingCommentMessage('');
    }
  }

  return (
    <TeacherPageShell
      title="Avisos"
      description="Publica recordatorios, materiales o enlaces para la clase activa."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
      actions={
        <Button onClick={openCreateModal} disabled={!workspace.selectedClassId}>
          Nuevo aviso
        </Button>
      }
    >
      <Card className="space-y-4 p-4">
        {actionError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {actionError}
          </div>
        ) : null}

        <DataTable
          emptyMessage="No hay avisos publicados para esta clase."
          rows={announcements}
          columns={[
            { key: 'title', header: 'Aviso', render: (item) => item.title },
            {
              key: 'type',
              header: 'Tipo',
              render: (item) => <Badge>{getAnnouncementTypeLabel(item.type)}</Badge>
            },
            {
              key: 'createdAt',
              header: 'Registro',
              render: (item) => formatDate(item.createdAt)
            },
            {
              key: 'message',
              header: 'Detalle',
              render: (item) => (
                <div className="max-w-xl space-y-1">
                  <p className="whitespace-pre-wrap">{item.message}</p>
                  {item.linkUrl ? (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-medium text-brand-primary hover:underline"
                    >
                      Abrir enlace
                    </a>
                  ) : null}
                  <AttachmentList attachments={getAnnouncementAttachments(item)} />
                </div>
              )
            },
            {
              key: 'actions',
              header: 'Acciones',
              render: (item) => (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => void openDetailModal(item)}>
                    Ver aviso
                  </Button>
                  <Button variant="secondary" onClick={() => openEditModal(item)}>
                    Editar
                  </Button>
                  <Button variant="secondary" onClick={() => void handleDelete(item)}>
                    Eliminar
                  </Button>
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
            <Button variant="secondary" disabled={page <= 1} onClick={() => void loadAnnouncements(workspace.selectedClassId, page - 1)}>
              Anterior
            </Button>
            <Button variant="secondary" disabled={page >= totalPages} onClick={() => void loadAnnouncements(workspace.selectedClassId, page + 1)}>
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
          setEditingAnnouncementId(null);
          setFormFiles([]);
          setCurrentAttachments([]);
        }}
        title={editingAnnouncementId ? 'Editar aviso' : 'Nuevo aviso'}
      >
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <label className="block space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Título</span>
            <Input value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))} required />
          </label>

          <label className="block space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Tipo</span>
            <Select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as Announcement['type'] }))}>
              <option value="announcement">Aviso</option>
              <option value="reminder">Recordatorio</option>
              <option value="material">Material</option>
              <option value="link">Enlace</option>
            </Select>
          </label>

          <label className="block space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Detalle</span>
            <Textarea
              value={form.message}
              onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
              rows={6}
              required
            />
          </label>

          <label className="block space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Enlace opcional</span>
            <Input
              value={form.linkUrl}
              placeholder="https://..."
              onChange={(event) => setForm((current) => ({ ...current, linkUrl: event.target.value }))}
            />
          </label>

          <div className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Adjunto opcional</span>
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

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit">{editingAnnouncementId ? 'Guardar cambios' : 'Publicar aviso'}</Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setActiveAnnouncement(null);
          setComments([]);
          setCommentMessage('');
        }}
        title={activeAnnouncement?.title ?? 'Aviso'}
        className="max-w-3xl"
      >
        {activeAnnouncement ? (
          <div className="space-y-5">
            <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <Badge>{getAnnouncementTypeLabel(activeAnnouncement.type)}</Badge>
                <span className="text-sm text-slate-500">{formatDate(activeAnnouncement.createdAt)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-slate-700">{activeAnnouncement.message}</p>
              {activeAnnouncement.linkUrl ? (
                <a href={activeAnnouncement.linkUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-primary hover:underline">
                  Abrir enlace
                </a>
              ) : null}
              {getAnnouncementAttachments(activeAnnouncement).length ? (
                <AttachmentList attachments={getAnnouncementAttachments(activeAnnouncement)} />
              ) : null}
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-ink">Comentarios</h3>
              <div className="max-h-[280px] space-y-3 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-4">
                {comments.length > 0 ? (
                  comments.map((comment) => (
                    <div key={comment.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-ink">
                            {comment.firstName} {comment.lastName}
                          </span>
                          <Badge variant="default">{comment.role === 'teacher' ? 'Docente' : comment.role === 'student' ? 'Estudiante' : 'Usuario'}</Badge>
                          <span className="text-slate-500">{new Date(comment.createdAt).toLocaleString('es-PE')}</span>
                        </div>
                        {comment.userId === user?.id ? (
                          <div className="flex gap-2">
                            <Button type="button" variant="secondary" className="h-8 px-3 text-xs" onClick={() => openCommentEditor(comment)}>
                              Editar
                            </Button>
                            <Button type="button" variant="secondary" className="h-8 px-3 text-xs" onClick={() => void handleDeleteComment(comment.id)}>
                              Eliminar
                            </Button>
                          </div>
                        ) : null}
                      </div>
                      {editingCommentId === comment.id ? (
                        <div className="mt-3 space-y-3">
                          <Textarea
                            rows={3}
                            value={editingCommentMessage}
                            onChange={(event) => setEditingCommentMessage(event.target.value)}
                          />
                          <div className="flex justify-end gap-2">
                            <Button type="button" variant="secondary" className="h-9 px-3 text-xs" onClick={() => setEditingCommentId(null)}>
                              Cancelar
                            </Button>
                            <Button type="button" className="h-9 px-3 text-xs" onClick={() => void handleUpdateComment()}>
                              Guardar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{comment.message}</p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">Todavía no hay comentarios en este aviso.</p>
                )}
              </div>

              <div className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <Textarea
                  rows={4}
                  placeholder="Escribe un comentario para este aviso."
                  value={commentMessage}
                  onChange={(event) => setCommentMessage(event.target.value)}
                />
                <div className="flex justify-end">
                  <Button onClick={() => void handleCreateComment()} disabled={!commentMessage.trim()}>
                    Comentar
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </TeacherPageShell>
  );
}
