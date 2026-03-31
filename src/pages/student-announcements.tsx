import { useEffect, useMemo, useState } from 'react';
import {
  createAnnouncementComment,
  deleteAnnouncementComment,
  getAnnouncementComments,
  getMyAnnouncements,
  updateAnnouncementComment
} from '../api/announcements.api';
import { AttachmentList } from '../components/common/attachment-preview';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Modal } from '../components/ui/modal';
import { Textarea } from '../components/ui/textarea';
import { useAuth } from '../hooks/useAuth';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
import type { Announcement, AnnouncementComment, StudentAnnouncement } from '../types/domain';

function getAnnouncementAttachments(
  item: Pick<StudentAnnouncement, 'attachments' | 'attachmentUrl' | 'attachmentName' | 'attachmentMimeType'>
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

const PAGE_SIZE = 10;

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

export function StudentAnnouncementsPage() {
  const { user } = useAuth();
  const workspace = useStudentWorkspace();
  const [announcements, setAnnouncements] = useState<StudentAnnouncement[]>([]);
  const [page, setPage] = useState(1);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [activeAnnouncement, setActiveAnnouncement] = useState<StudentAnnouncement | null>(null);
  const [comments, setComments] = useState<AnnouncementComment[]>([]);
  const [commentMessage, setCommentMessage] = useState('');
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingCommentMessage, setEditingCommentMessage] = useState('');

  useEffect(() => {
    void getMyAnnouncements().then(setAnnouncements);
  }, []);

  const filteredAnnouncements = useMemo(
    () =>
      announcements.filter((item) => {
        if (workspace.selectedClassId) {
          return item.classId === workspace.selectedClassId;
        }

        if (workspace.selectedCycleId) {
          return workspace.filteredClassList.some((schoolClass) => schoolClass.id === item.classId);
        }

        return true;
      }),
    [announcements, workspace.filteredClassList, workspace.selectedClassId, workspace.selectedCycleId]
  );

  useEffect(() => {
    setPage(1);
  }, [workspace.selectedCycleId, workspace.selectedClassId, announcements.length]);

  const totalPages = Math.max(1, Math.ceil(filteredAnnouncements.length / PAGE_SIZE));
  const paginatedAnnouncements = useMemo(
    () => filteredAnnouncements.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredAnnouncements, page]
  );

  async function openDetailModal(item: StudentAnnouncement) {
    setActiveAnnouncement(item);
    setCommentMessage('');
    setComments(await getAnnouncementComments(item.id));
    setIsDetailOpen(true);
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
    <StudentPageShell
      title="Avisos"
      description="Revisa recordatorios, materiales y mensajes publicados por tus docentes."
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
          emptyMessage="No hay avisos publicados para este contexto."
          rows={paginatedAnnouncements}
          columns={[
            { key: 'title', header: 'Aviso', render: (item) => item.title },
            {
              key: 'classId',
              header: 'Curso',
              render: (item) =>
                workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.displayName ||
                workspace.classList.find((schoolClass) => schoolClass.id === item.classId)?.name ||
                'Sin curso'
            },
            {
              key: 'type',
              header: 'Tipo',
              render: (item) => <Badge>{getAnnouncementTypeLabel(item.type)}</Badge>
            },
            {
              key: 'createdAt',
              header: 'Fecha',
              render: (item) => formatDate(item.createdAt)
            },
            {
              key: 'message',
              header: 'Detalle',
              render: (item) => (
                <div className="max-w-xl space-y-1">
                  <p className="whitespace-pre-wrap">{item.message}</p>
                  {item.linkUrl ? (
                    <a href={item.linkUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-primary hover:underline">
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
                <Button variant="secondary" onClick={() => void openDetailModal(item)}>
                  Ver aviso
                </Button>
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
            Total: <span className="font-semibold text-ink">{filteredAnnouncements.length}</span>
          </p>
        </div>
      </Card>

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
    </StudentPageShell>
  );
}
