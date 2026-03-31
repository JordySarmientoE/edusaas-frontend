import type { LucideIcon } from 'lucide-react';
import {
  BookOpenCheck,
  BookMarked,
  Building2,
  ClipboardList,
  CalendarRange,
  ChartColumnIncreasing,
  Compass,
  GraduationCap,
  Layers3,
  LibraryBig,
  Megaphone,
  NotebookPen,
  Settings2,
  ShieldCheck,
  UserRound
} from 'lucide-react';
import type { UserRole } from '../types/auth';

export type NavigationItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  roles: UserRole[];
};

const navigationItems: NavigationItem[] = [
  {
    to: '/schools',
    label: 'Colegios',
    icon: Building2,
    roles: ['super_admin']
  },
  {
    to: '/admin/users',
    label: 'Usuarios',
    icon: UserRound,
    roles: ['school_admin']
  },
  {
    to: '/admin/cycles',
    label: 'Ciclos',
    icon: CalendarRange,
    roles: ['school_admin']
  },
  {
    to: '/admin/grades',
    label: 'Grados',
    icon: Layers3,
    roles: ['school_admin']
  },
  {
    to: '/admin/courses',
    label: 'Cursos',
    icon: LibraryBig,
    roles: ['school_admin']
  },
  {
    to: '/admin/sections',
    label: 'Secciones',
    icon: ClipboardList,
    roles: ['school_admin']
  },
  {
    to: '/admin/classes',
    label: 'Clases',
    icon: GraduationCap,
    roles: ['school_admin']
  },
  {
    to: '/admin/enrollments',
    label: 'Matrículas',
    icon: BookOpenCheck,
    roles: ['school_admin']
  },
  {
    to: '/admin/settings',
    label: 'Configuración',
    icon: Settings2,
    roles: ['school_admin']
  },
  {
    to: '/teaching/overview',
    label: 'Resumen',
    icon: BookMarked,
    roles: ['teacher']
  },
  {
    to: '/teaching/agenda',
    label: 'Agenda',
    icon: GraduationCap,
    roles: ['teacher']
  },
  {
    to: '/teaching/tasks',
    label: 'Tareas',
    icon: NotebookPen,
    roles: ['teacher']
  },
  {
    to: '/teaching/announcements',
    label: 'Avisos',
    icon: Megaphone,
    roles: ['teacher']
  },
  {
    to: '/teaching/attendance',
    label: 'Asistencia',
    icon: ClipboardList,
    roles: ['teacher']
  },
  {
    to: '/teaching/grades',
    label: 'Notas',
    icon: BookOpenCheck,
    roles: ['teacher']
  },
  {
    to: '/teaching/discipline',
    label: 'Disciplina',
    icon: ShieldCheck,
    roles: ['teacher']
  },
  {
    to: '/student/overview',
    label: 'Resumen',
    icon: BookMarked,
    roles: ['student']
  },
  {
    to: '/student/announcements',
    label: 'Avisos',
    icon: Megaphone,
    roles: ['student']
  },
  {
    to: '/student/attendance',
    label: 'Asistencia',
    icon: ClipboardList,
    roles: ['student']
  },
  {
    to: '/student/schedule',
    label: 'Horario',
    icon: CalendarRange,
    roles: ['student']
  },
  {
    to: '/student/discipline',
    label: 'Disciplina',
    icon: ShieldCheck,
    roles: ['student']
  },
  {
    to: '/student/tasks',
    label: 'Tareas',
    icon: NotebookPen,
    roles: ['student']
  },
  {
    to: '/student/grades',
    label: 'Notas',
    icon: BookOpenCheck,
    roles: ['student']
  },
  {
    to: '/family/overview',
    label: 'Resumen',
    icon: Compass,
    roles: ['parent']
  },
  {
    to: '/family/announcements',
    label: 'Avisos',
    icon: Megaphone,
    roles: ['parent']
  },
  {
    to: '/family/attendance',
    label: 'Asistencia',
    icon: ClipboardList,
    roles: ['parent']
  },
  {
    to: '/family/schedule',
    label: 'Horario',
    icon: CalendarRange,
    roles: ['parent']
  },
  {
    to: '/family/tasks',
    label: 'Tareas',
    icon: NotebookPen,
    roles: ['parent']
  },
  {
    to: '/family/discipline',
    label: 'Disciplina',
    icon: ShieldCheck,
    roles: ['parent']
  },
  {
    to: '/family/grades',
    label: 'Notas',
    icon: BookOpenCheck,
    roles: ['parent']
  },
  {
    to: '/reports',
    label: 'Reportes',
    icon: ChartColumnIncreasing,
    roles: ['school_admin']
  },
  {
    to: '/account',
    label: 'Cuenta',
    icon: UserRound,
    roles: ['super_admin', 'school_admin', 'teacher', 'student', 'parent']
  }
];

export function getNavigationForRole(role?: UserRole | null): NavigationItem[] {
  if (!role) {
    return [];
  }

  return navigationItems.filter((item) => item.roles.includes(role));
}
