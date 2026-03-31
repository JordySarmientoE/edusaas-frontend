import { Bell, BookOpen, CheckCheck, ClipboardCheck, FileText, LogOut, MessageSquareText, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead
} from '../../api/notifications.api';
import { useAuth } from '../../hooks/useAuth';
import { getRoleLabel } from '../../lib/role-labels';
import { useTheme } from '../../hooks/useTheme';
import type { AppNotification } from '../../types/notification';
import type { UserRole } from '../../types/auth';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';
import { UserAvatar } from '../ui/avatar';

function getTaskTypeLabel(taskType: string | null) {
  if (taskType === 'exam') return 'Examen';
  if (taskType === 'practice') return 'Práctica';
  if (taskType === 'project') return 'Proyecto';
  if (taskType === 'participation') return 'Participación';
  if (taskType === 'other') return 'Actividad';
  return 'Tarea';
}

function getAnnouncementTypeLabel(announcementType: string | null) {
  if (announcementType === 'reminder') return 'Recordatorio';
  if (announcementType === 'material') return 'Material';
  if (announcementType === 'link') return 'Enlace';
  return 'Aviso';
}

function getNotificationPresentation(item: AppNotification) {
  const metadata = item.metadata ?? {};
  const taskType = typeof metadata.taskType === 'string' ? metadata.taskType : null;
  const announcementType = typeof metadata.announcementType === 'string' ? metadata.announcementType : null;

  if (item.type === 'task_created' || item.type === 'task') {
    return {
      label: getTaskTypeLabel(taskType),
      icon: ClipboardCheck,
      accent: 'bg-sky-50 text-sky-700'
    };
  }

  if (item.type === 'task_graded' || item.type === 'graded') {
    return {
      label: 'Calificación',
      icon: BookOpen,
      accent: 'bg-emerald-50 text-emerald-700'
    };
  }

  if (item.type === 'announcement_created' || item.type === 'announcement') {
    return {
      label: getAnnouncementTypeLabel(announcementType),
      icon: FileText,
      accent: 'bg-amber-50 text-amber-700'
    };
  }

  if (item.type === 'announcement_comment') {
    return {
      label: 'Comentario',
      icon: MessageSquareText,
      accent: 'bg-violet-50 text-violet-700'
    };
  }

  if (item.type === 'incident_created' || item.type === 'incident') {
    return {
      label: 'Disciplina',
      icon: ShieldAlert,
      accent: 'bg-rose-50 text-rose-700'
    };
  }

  if (item.type === 'attendance_alert') {
    return {
      label: 'Asistencia',
      icon: ClipboardCheck,
      accent: 'bg-orange-50 text-orange-700'
    };
  }

  if (item.type === 'document_issued' || item.type === 'document') {
    return {
      label: 'Documento',
      icon: FileText,
      accent: 'bg-slate-100 text-slate-700'
    };
  }

  return {
    label: 'Actividad',
    icon: Bell,
    accent: 'bg-slate-100 text-slate-700'
  };
}

function getNotificationContextLines(item: AppNotification) {
  const metadata = item.metadata ?? {};
  const lines: string[] = [];
  const className = typeof metadata.className === 'string' ? metadata.className : null;
  const studentName = typeof metadata.studentName === 'string' ? metadata.studentName : null;
  const scaledScore = metadata.scaledScore;
  const attendanceDate = typeof metadata.attendanceDate === 'string' ? metadata.attendanceDate : null;

  if (studentName) {
    lines.push(`Hijo: ${studentName}`);
  }

  if (className) {
    lines.push(`Curso: ${className}`);
  }

  if (scaledScore !== undefined && scaledScore !== null && scaledScore !== '') {
    lines.push(`Nota: ${String(scaledScore)}`);
  }

  if (attendanceDate) {
    lines.push(`Fecha: ${attendanceDate}`);
  }

  return lines;
}

function formatNotificationDate(createdAt: string) {
  try {
    return new Intl.DateTimeFormat('es-PE', {
      dateStyle: 'short',
      timeStyle: 'short'
    }).format(new Date(createdAt));
  } catch {
    return createdAt;
  }
}

function getRoleBasePath(role?: UserRole | null) {
  if (role === 'teacher') return '/teaching';
  if (role === 'student') return '/student';
  if (role === 'parent') return '/family';
  if (role === 'school_admin') return '/admin';
  return '/';
}

function resolveNotificationTargetPath(item: AppNotification, role?: UserRole | null) {
  const base = getRoleBasePath(role);
  const metadata = item.metadata ?? {};

  if (typeof metadata.announcementId === 'string') {
    return role === 'school_admin' ? '/admin/classes' : `${base}/announcements`;
  }

  if (typeof metadata.taskId === 'string') {
    if (item.type === 'task_graded') {
      return role === 'teacher' ? `${base}/grades` : `${base}/tasks`;
    }
    return role === 'school_admin' ? '/admin/classes' : `${base}/tasks`;
  }

  if (typeof metadata.incidentId === 'string') {
    return role === 'school_admin' ? '/reports' : `${base}/discipline`;
  }

  if (typeof metadata.attendanceDate === 'string') {
    return role === 'school_admin' ? '/reports' : `${base}/attendance`;
  }

  if (typeof metadata.documentId === 'string') {
    return role === 'student' || role === 'parent' ? '/account' : '/reports';
  }

  switch (item.type) {
    case 'task_created':
      return role === 'school_admin' ? '/admin/classes' : `${base}/tasks`;
    case 'task_graded':
      return role === 'teacher' ? `${base}/grades` : `${base}/tasks`;
    case 'announcement_created':
    case 'announcement_comment':
      return role === 'school_admin' ? '/admin/classes' : `${base}/announcements`;
    case 'incident_created':
      return role === 'school_admin' ? '/reports' : `${base}/discipline`;
    case 'attendance_alert':
      return role === 'school_admin' ? '/reports' : `${base}/attendance`;
    case 'document_issued':
      return role === 'student' || role === 'parent' ? '/account' : '/reports';
    default:
      return null;
  }
}

export function Topbar() {
  const { user, logout } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    let isMounted = true;

    async function loadNotifications() {
      if (!user?.schoolId) {
        if (isMounted) {
          setNotifications([]);
        }
        return;
      }

      try {
        const items = await getMyNotifications();
        if (isMounted) {
          setNotifications(items.slice(0, 6));
        }
      } catch {
        if (isMounted) {
          setNotifications([]);
        }
      }
    }

    void loadNotifications();

    return () => {
      isMounted = false;
    };
  }, [user?.id, user?.schoolId]);

  const unreadCount = notifications.filter((item) => !item.isRead).length;

  async function handleMarkRead(id: string) {
    await markNotificationAsRead(id);
    setNotifications((current) =>
      current.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
  }

  async function handleReadAll() {
    await markAllNotificationsAsRead();
    setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
  }

  async function handleOpenNotification(item: AppNotification) {
    const target = resolveNotificationTargetPath(item, user?.role);
    setIsNotificationsOpen(false);

    if (target) {
      navigate(target);
    }

    if (!item.isRead) {
      void handleMarkRead(item.id).catch(() => undefined);
    }
  }

  return (
    <>
      <header className="flex flex-col gap-4 rounded-[28px] bg-white/90 p-5 shadow-soft md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-sm text-slate-500">Sesión activa</p>
          <h1 className="truncate text-2xl font-semibold text-ink">{theme.schoolName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {theme.principalName ? `Dirección: ${theme.principalName}` : 'Acceso institucional'}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <button
            className="relative self-start rounded-2xl border border-slate-200 p-3 text-slate-500 transition hover:border-brand-primary hover:text-brand-primary sm:self-auto"
            onClick={() => setIsNotificationsOpen(true)}
            type="button"
            aria-label="Abrir notificaciones"
            title="Abrir notificaciones"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 ? (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">
                {unreadCount}
              </span>
            ) : null}
          </button>
          <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200 px-4 py-2">
            <UserAvatar
              src={user?.avatarUrl}
              name={user?.email ?? 'Usuario'}
              className="h-9 w-9 rounded-full"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user?.email ?? 'demo@edusaas.app'}</p>
              <p className="truncate text-xs text-slate-500">{getRoleLabel(user?.role)}</p>
            </div>
          </div>
          <Button variant="secondary" onClick={() => void logout()} className="gap-2 sm:w-auto">
            <LogOut className="h-4 w-4" />
            Salir
          </Button>
        </div>
      </header>

      <Modal isOpen={isNotificationsOpen} onClose={() => setIsNotificationsOpen(false)} title="Notificaciones">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-slate-500">Revisa tu actividad reciente sin salir de la pantalla actual.</p>
            {notifications.length > 0 ? (
              <Button variant="secondary" className="gap-2" onClick={() => void handleReadAll()}>
                <CheckCheck className="h-4 w-4" />
                Marcar todo
              </Button>
            ) : null}
          </div>

          {notifications.length === 0 ? (
            <div className="rounded-3xl bg-slate-50 p-5 text-sm text-slate-500">
              No hay notificaciones para mostrar en este momento.
            </div>
          ) : (
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => void handleOpenNotification(item)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      void handleOpenNotification(item);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className="w-full cursor-pointer rounded-3xl border border-slate-200 p-4 text-left transition hover:border-brand-primary/40 hover:bg-slate-50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      {(() => {
                        const presentation = getNotificationPresentation(item);
                        const Icon = presentation.icon;
                        const contextLines = getNotificationContextLines(item);

                        return (
                          <>
                            <div className="flex items-center gap-3">
                              <span className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl ${presentation.accent}`}>
                                <Icon className="h-5 w-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-ink">{item.title}</p>
                                <p className="mt-0.5 text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
                                  {presentation.label}
                                </p>
                              </div>
                            </div>
                            <p className="mt-3 text-sm text-slate-600">{item.message}</p>
                            {contextLines.length > 0 ? (
                              <div className="mt-3 space-y-1 text-xs text-slate-500">
                                {contextLines.map((line) => (
                                  <p key={line}>{line}</p>
                                ))}
                              </div>
                            ) : null}
                            <p className="mt-3 text-xs text-slate-400">{formatNotificationDate(item.createdAt)}</p>
                          </>
                        );
                      })()}
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {!item.isRead ? (
                        <Button
                          variant="ghost"
                          onClick={(event) => {
                            event.stopPropagation();
                            void handleMarkRead(item.id);
                          }}
                        >
                          Leer
                        </Button>
                      ) : null}
                      <span className="text-xs text-slate-400">
                        {resolveNotificationTargetPath(item, user?.role) ? 'Abrir' : 'Detalle'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
