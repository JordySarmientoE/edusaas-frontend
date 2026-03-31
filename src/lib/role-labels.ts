import type { UserRole } from '../types/auth';

export const roleLabels: Record<UserRole, string> = {
  super_admin: 'Super admin',
  school_admin: 'Administrador escolar',
  teacher: 'Docente',
  student: 'Estudiante',
  parent: 'Padre o madre'
};

export function getRoleLabel(role?: UserRole | null): string {
  if (!role) {
    return 'Sin acceso activo';
  }

  return roleLabels[role] ?? role;
}
