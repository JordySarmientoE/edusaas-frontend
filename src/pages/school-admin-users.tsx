import { FormEvent, useEffect, useState } from 'react';
import {
  activateUser,
  associateUserByEmail,
  deactivateUser,
  getUsers,
  linkParentToStudent,
  type UserMembershipFilterStatus
} from '../api/users.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import { getRoleLabel } from '../lib/role-labels';
import type { AdminUserMembership } from '../types/domain';
import type { UserRole } from '../types/auth';

export function SchoolAdminUsersPage() {
  const [users, setUsers] = useState<AdminUserMembership[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | UserMembershipFilterStatus>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLinkParentOpen, setIsLinkParentOpen] = useState(false);
  const [selectedParent, setSelectedParent] = useState<AdminUserMembership | null>(null);
  const [studentOptions, setStudentOptions] = useState<AdminUserMembership[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [isLinkingStudent, setIsLinkingStudent] = useState(false);
  const [userForm, setUserForm] = useState({
    email: '',
    role: 'teacher' as UserRole,
    studentId: ''
  });
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');

  async function loadUsers(
    nextSearch = search,
    nextPage = page,
    nextStatus: 'all' | UserMembershipFilterStatus = status,
    nextRole: 'all' | UserRole = roleFilter
  ) {
    const result = await getUsers({
      search: nextSearch,
      page: nextPage,
      status: nextStatus === 'all' ? undefined : nextStatus,
      role: nextRole === 'all' ? undefined : nextRole
    });
    setUsers(result.data);
    setTotal(result.total);
    setTotalPages(result.totalPages);
    setPage(result.page);
  }

  useEffect(() => {
    void loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadStudentOptions(nextSearch = studentSearch) {
    const result = await getUsers({
      role: 'student',
      status: 'active',
      search: nextSearch,
      page: 1,
      limit: 50
    });

    setStudentOptions(result.data);
  }

  async function handleCreateUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setFormMessage('');

    const email = userForm.email.trim();

    if (!email) {
      setFormError('Ingresa un correo para asignar el acceso.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email)) {
      setFormError('Ingresa un correo válido.');
      return;
    }

    const result = await associateUserByEmail({
      email,
      role: userForm.role
    });

    if (userForm.role === 'parent' && userForm.studentId && result.type === 'membership') {
      await linkParentToStudent(result.membership.userId, userForm.studentId);
      setFormMessage('El acceso quedó asignado y el padre fue vinculado al alumno.');
    } else if (userForm.role === 'parent' && userForm.studentId && result.type === 'invitation') {
      setFormMessage('La invitación quedó pendiente. Cuando el padre complete su registro, podrás vincularlo al alumno desde esta misma pantalla.');
    } else {
      setFormMessage(
        result.type === 'membership'
          ? 'El acceso quedó asignado al colegio.'
          : 'La invitación quedó pendiente para cuando la persona se registre.'
      );
    }

    setUserForm({ email: '', role: 'teacher', studentId: '' });
    setIsCreateOpen(false);
    await loadUsers(search, 1, status, roleFilter);
  }

  async function handleToggleMembership(membershipId: string, isActive: boolean) {
    if (isActive) {
      await deactivateUser(membershipId);
    } else {
      await activateUser(membershipId);
    }

    await loadUsers(search, page, status, roleFilter);
  }

  async function handleOpenLinkParent(item: AdminUserMembership) {
    setSelectedParent(item);
    setStudentSearch('');
    setSelectedStudentId('');
    setFormError('');
    setFormMessage('');
    setIsLinkParentOpen(true);
    await loadStudentOptions('');
  }

  async function handleLinkParentToStudent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedParent) {
      setFormError('Selecciona un padre antes de continuar.');
      return;
    }

    if (!selectedStudentId) {
      setFormError('Selecciona un alumno para crear el vínculo.');
      return;
    }

    setFormError('');
    setFormMessage('');
    setIsLinkingStudent(true);

    try {
      await linkParentToStudent(selectedParent.userId, selectedStudentId);
      setFormMessage('El padre quedó vinculado al alumno correctamente.');
      setIsLinkParentOpen(false);
      setSelectedParent(null);
      setSelectedStudentId('');
      setStudentSearch('');
      await loadUsers(search, page, status, roleFilter);
    } finally {
      setIsLinkingStudent(false);
    }
  }

  function getMembershipStatusBadge(item: AdminUserMembership) {
    if (item.status === 'pending') {
      return <Badge variant="warning">Pendiente</Badge>;
    }

    if (item.status === 'inactive') {
      return <Badge variant="warning">Inactivo</Badge>;
    }

    return <Badge variant="success">Activo</Badge>;
  }

  function getMembershipAction(item: AdminUserMembership) {
    if (item.status === 'pending') {
      return <span className="text-slate-400">Registro pendiente</span>;
    }

    return (
      <div className="flex flex-wrap gap-2">
        {item.role === 'parent' ? (
          <Button variant="secondary" onClick={() => void handleOpenLinkParent(item)}>
            Vincular estudiante
          </Button>
        ) : null}
        <Button
          variant="secondary"
          onClick={() => void handleToggleMembership(item.membershipId, item.status === 'active')}
        >
          {item.status === 'active' ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Usuarios" description="Asigna accesos por correo y administra las membresías activas del colegio.">
          <Button
            onClick={() => {
              setFormError('');
              setFormMessage('');
              setIsCreateOpen(true);
            }}
          >
            Asignar acceso
          </Button>
        </PageHeader>

        <Card className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px_220px_auto] md:items-center">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Busca por nombre o correo" />
          <Select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value as 'all' | UserRole)}>
            <option value="all">Todos los roles</option>
            <option value="teacher">Profesor</option>
            <option value="student">Alumno</option>
            <option value="parent">Padre</option>
            <option value="school_admin">Admin colegio</option>
          </Select>
          <Select value={status} onChange={(event) => setStatus(event.target.value as 'all' | UserMembershipFilterStatus)}>
            <option value="all">Todos los estados</option>
            <option value="active">Activos</option>
            <option value="inactive">Inactivos</option>
            <option value="pending">Pendientes</option>
          </Select>
          <Button className="md:min-w-[120px]" variant="secondary" onClick={() => void loadUsers(search, 1, status, roleFilter)}>
            Buscar
          </Button>
        </Card>

        {formMessage ? (
          <Card className="border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-700">
            {formMessage}
          </Card>
        ) : null}

        <Card className="space-y-4 p-4">
          <DataTable
            emptyMessage="No hay accesos asignados todavía."
            rows={users}
            columns={[
              {
                key: 'name',
                header: 'Usuario',
                render: (item) => `${item.firstName} ${item.lastName}`
              },
              { key: 'email', header: 'Correo', render: (item) => item.email },
              { key: 'role', header: 'Rol', render: (item) => <Badge>{getRoleLabel(item.role)}</Badge> },
              {
                key: 'links',
                header: 'Vínculos',
                render: (item) => {
                  if (item.role === 'parent') {
                    if (!item.linkedStudents || item.linkedStudents.length === 0) {
                      return <span className="text-slate-400">Sin hijos vinculados</span>;
                    }

                    return (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-ink">
                          Hijo{item.linkedStudents.length > 1 ? 's' : ''}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.linkedStudents.map((student) => (
                            <Badge key={student.id}>{student.firstName} {student.lastName}</Badge>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  if (item.role === 'student') {
                    if (!item.linkedParents || item.linkedParents.length === 0) {
                      return <span className="text-slate-400">Sin padres vinculados</span>;
                    }

                    return (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-ink">
                          Padre{item.linkedParents.length > 1 ? 's' : ''}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {item.linkedParents.map((parent) => (
                            <Badge key={parent.id}>{parent.firstName} {parent.lastName}</Badge>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  return <span className="text-slate-400">-</span>;
                }
              },
              {
                key: 'status',
                header: 'Acceso',
                render: (item) => getMembershipStatusBadge(item)
              },
              {
                key: 'actions',
                header: 'Acciones',
                render: (item) => getMembershipAction(item)
              }
            ]}
          />

          <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Página <span className="font-semibold text-ink">{page}</span> de <span className="font-semibold text-ink">{Math.max(totalPages, 1)}</span>
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" disabled={page <= 1} onClick={() => void loadUsers(search, page - 1)}>Anterior</Button>
              <Button variant="secondary" disabled={page >= totalPages} onClick={() => void loadUsers(search, page + 1)}>Siguiente</Button>
            </div>
            <p>
              Total: <span className="font-semibold text-ink">{total}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Asignar acceso">
          <form className="space-y-4" onSubmit={(event) => void handleCreateUser(event)}>
            <p className="text-sm text-slate-500">
              Si la persona ya tiene cuenta, se le asignará el acceso de inmediato. Si todavía no se registra, quedará una invitación pendiente por correo.
            </p>
            {formError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {formError}
              </div>
            ) : null}
            <Input
              placeholder="Correo"
              value={userForm.email}
              onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))}
            />
            <Select
              value={userForm.role}
              onChange={async (event) => {
                const nextRole = event.target.value as UserRole;
                setUserForm((current) => ({ ...current, role: nextRole, studentId: nextRole === 'parent' ? current.studentId : '' }));

                if (nextRole === 'parent') {
                  await loadStudentOptions('');
                }
              }}
            >
              <option value="teacher">Profesor</option>
              <option value="student">Alumno</option>
              <option value="parent">Padre</option>
              <option value="school_admin">Admin colegio</option>
            </Select>
            {userForm.role === 'parent' ? (
              <>
                <label className="space-y-2">
                  <span className="text-sm font-medium text-slate-600">Alumno a vincular</span>
                  <Select
                    value={userForm.studentId}
                    onChange={(event) => setUserForm((current) => ({ ...current, studentId: event.target.value }))}
                  >
                    <option value="">Selecciona un alumno</option>
                    {studentOptions.map((student) => (
                      <option key={student.userId} value={student.userId}>
                        {student.firstName} {student.lastName} - {student.email}
                      </option>
                    ))}
                  </Select>
                </label>
                <p className="text-sm text-slate-500">
                  Si el padre ya tiene cuenta, quedará vinculado al alumno en este paso. Si aún no se registra, el vínculo se hará luego desde la tabla.
                </p>
              </>
            ) : null}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
              <Button type="submit">Asignar acceso</Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={isLinkParentOpen}
          onClose={() => {
            setIsLinkParentOpen(false);
            setSelectedParent(null);
          }}
          title="Vincular estudiante"
        >
          <form className="space-y-4" onSubmit={(event) => void handleLinkParentToStudent(event)}>
            <p className="text-sm text-slate-500">
              {selectedParent
                ? `Selecciona el alumno que se vinculará a ${selectedParent.firstName} ${selectedParent.lastName}.`
                : 'Selecciona el alumno que deseas vincular.'}
            </p>

            {formError ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {formError}
              </div>
            ) : null}

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Buscar alumno</span>
              <div className="flex gap-2">
                <Input
                  placeholder="Nombre o correo del alumno"
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                />
                <Button type="button" variant="secondary" onClick={() => void loadStudentOptions(studentSearch)}>
                  Buscar
                </Button>
              </div>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-600">Alumno</span>
              <Select value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}>
                <option value="">Selecciona un alumno</option>
                {studentOptions.map((student) => (
                  <option key={student.userId} value={student.userId}>
                    {student.firstName} {student.lastName} - {student.email}
                  </option>
                ))}
              </Select>
            </label>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {selectedStudentId
                ? `Alumno seleccionado: ${
                    studentOptions.find((student) => student.userId === selectedStudentId)?.firstName ?? ''
                  } ${
                    studentOptions.find((student) => student.userId === selectedStudentId)?.lastName ?? ''
                  }`
                : 'Busca y selecciona un alumno activo del colegio.'}
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setIsLinkParentOpen(false);
                  setSelectedParent(null);
                }}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isLinkingStudent || !selectedStudentId}>
                Vincular
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
