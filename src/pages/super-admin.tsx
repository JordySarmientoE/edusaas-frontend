import axios from 'axios';
import { FormEvent, useEffect, useState } from 'react';
import { activateSchool, assignSchoolAdmin, createSchool, deactivateSchool, getSchoolAdmins, getSchools } from '../api/schools.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { EmptyState } from '../components/ui/empty-state';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import type { School, SchoolAdminSummary } from '../types/domain';

export function SuperAdminPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [form, setForm] = useState({ name: '', slug: '', contactEmail: '' });
  const [error, setError] = useState<string | null>(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [adminsBySchool, setAdminsBySchool] = useState<Record<string, SchoolAdminSummary[]>>({});
  const [adminEmail, setAdminEmail] = useState('');
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminSuccess, setAdminSuccess] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isAssignAdminModalOpen, setIsAssignAdminModalOpen] = useState(false);

  function normalizeSchoolKey(value: string) {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
  }

  function isValidEmail(value: string) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function getErrorMessage(cause: unknown) {
    if (axios.isAxiosError(cause)) {
      const message = cause.response?.data?.message;

      if (Array.isArray(message) && message.length > 0) {
        return String(message[0]);
      }

      if (typeof message === 'string') {
        return message;
      }
    }

    return 'No pudimos completar la acción. Intenta nuevamente.';
  }

  async function loadSchools(nextSearch?: string, nextPage?: number) {
    setIsLoading(true);
    try {
      const result = await getSchools({
        search: nextSearch ?? search,
        page: nextPage ?? page,
        limit: 10
      });
      setSchools(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setPage(result.page);

      const adminEntries = await Promise.all(
        result.data.map(async (school) => [school.id, await getSchoolAdmins(school.id)] as const)
      );
      setAdminsBySchool(Object.fromEntries(adminEntries));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSchools();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreateSchool(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const schoolKey = normalizeSchoolKey(form.slug || form.name);

    if (!form.name.trim()) {
      setError('Ingresa el nombre del colegio');
      return;
    }

    if (!schoolKey) {
      setError('Ingresa un nombre corto válido para el colegio');
      return;
    }

    if (form.contactEmail.trim() && !isValidEmail(form.contactEmail.trim())) {
      setError('Ingresa un correo de contacto válido');
      return;
    }

    setError(null);

    try {
      await createSchool({
        name: form.name.trim(),
        slug: schoolKey,
        contactEmail: form.contactEmail.trim() || undefined
      });
      setForm({ name: '', slug: '', contactEmail: '' });
      setIsCreateModalOpen(false);
      await loadSchools(undefined, 1);
    } catch (cause) {
      setError(getErrorMessage(cause));
    }
  }

  async function handleDeactivate(id: string) {
    await deactivateSchool(id);
    await loadSchools();
  }

  async function handleActivate(id: string) {
    await activateSchool(id);
    await loadSchools();
  }

  async function handleAssignAdmin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedSchoolId) {
      setAdminError('Selecciona primero un colegio');
      return;
    }

    if (!isValidEmail(adminEmail.trim())) {
      setAdminError('Ingresa un correo valido para el administrador');
      return;
    }

    setAdminError(null);
    setAdminSuccess(null);

    try {
      const result = await assignSchoolAdmin(selectedSchoolId, {
        email: adminEmail.trim().toLowerCase()
      });

      setAdminEmail('');
      setAdminSuccess(
        result.type === 'membership'
          ? 'El usuario ya existia y fue asociado como administrador del colegio.'
          : 'La invitacion para administrador fue enviada y quedo pendiente de registro.'
      );
      await loadSchools();
    } catch (cause) {
      setAdminError(getErrorMessage(cause));
    }
  }

  const selectedSchool = schools.find((school) => school.id === selectedSchoolId) ?? null;

  return (
    <AppShell>
      <div className="min-w-0 space-y-6">
        <PageHeader
          title="Colegios"
          description="Crea, revisa y desactiva colegios desde la administración central."
        >
          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-600">
              Total registrados: <span className="font-semibold text-ink">{total}</span>
            </div>
            <Button
              onClick={() => {
                setError(null);
                setIsCreateModalOpen(true);
              }}
            >
              Nuevo colegio
            </Button>
          </div>
        </PageHeader>

        <div className="min-w-0 space-y-6">
            <Card className="min-w-0 grid gap-4 md:grid-cols-[minmax(0,1.5fr)_auto]">
              <div className="min-w-0">
                <p className="mb-2 text-sm font-medium text-slate-600">Buscar colegio</p>
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Busca por nombre o correo"
                />
              </div>
              <div className="flex min-w-0 items-end">
                <Button
                  className="w-full md:w-auto"
                  variant="secondary"
                  onClick={() => void loadSchools(search, 1)}
                >
                  Buscar
                </Button>
              </div>
            </Card>

            {isLoading ? (
              <Card className="text-sm text-slate-500">Cargando colegios...</Card>
            ) : schools.length === 0 ? (
              <EmptyState
                title="Aún no hay colegios registrados"
                description="Cuando crees el primer colegio, aparecerá aquí para que puedas revisarlo y administrarlo."
              />
            ) : (
              <Card className="min-w-0 space-y-4 p-4">
                <DataTable
                  emptyMessage="No encontramos colegios con ese criterio."
                  rows={schools}
                  columns={[
                    {
                      key: 'name',
                      header: 'Colegio',
                      render: (school) => (
                        <div>
                          <p className="font-semibold text-ink">{school.name}</p>
                          <p className="text-xs text-slate-500">{school.contactEmail ?? 'Sin correo registrado'}</p>
                        </div>
                      )
                    },
                    {
                      key: 'slug',
                      header: 'Nombre corto',
                      render: (school) => school.slug
                    },
                    {
                      key: 'admins',
                      header: 'Administradores',
                      render: (school) => {
                        const admins = adminsBySchool[school.id] ?? [];

                        if (admins.length === 0) {
                          return <span className="text-xs text-slate-400">Sin administrador asignado</span>;
                        }

                        return (
                          <div className="space-y-1">
                            {admins.map((admin) => (
                              <div key={admin.membershipId}>
                                <p className="text-sm font-semibold text-ink">
                                  {[admin.firstName, admin.lastName].filter(Boolean).join(' ') || 'Administrador'}
                                </p>
                                <p className="text-xs text-slate-500">{admin.email}</p>
                              </div>
                            ))}
                          </div>
                        );
                      }
                    },
                    {
                      key: 'status',
                      header: 'Estado',
                      render: (school) => (
                        <Badge variant={school.isActive ? 'success' : 'warning'}>
                          {school.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      )
                    },
                    {
                      key: 'actions',
                      header: 'Acciones',
                      render: (school) => (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant={selectedSchoolId === school.id ? 'primary' : 'secondary'}
                            disabled={!school.isActive}
                            onClick={() => {
                              setSelectedSchoolId(school.id);
                              setAdminError(null);
                              setAdminSuccess(null);
                              setAdminEmail('');
                              setIsAssignAdminModalOpen(true);
                            }}
                          >
                            Asignar admin
                          </Button>
                          {school.isActive ? (
                            <Button variant="secondary" onClick={() => void handleDeactivate(school.id)}>
                              Desactivar
                            </Button>
                          ) : (
                            <Button variant="secondary" onClick={() => void handleActivate(school.id)}>
                              Activar
                            </Button>
                          )}
                        </div>
                      )
                    }
                  ]}
                />

                <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <p>
                      Página <span className="font-semibold text-ink">{page}</span> de{' '}
                      <span className="font-semibold text-ink">{Math.max(totalPages, 1)}</span>
                    </p>
                    <p>
                      Mostrando <span className="font-semibold text-ink">{schools.length}</span> de{' '}
                      <span className="font-semibold text-ink">{total}</span> colegios
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      disabled={page <= 1}
                      onClick={() => void loadSchools(search, page - 1)}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={page >= totalPages}
                      onClick={() => void loadSchools(search, page + 1)}
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </Card>
            )}
        </div>

        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="Registrar colegio"
        >
          <form className="space-y-4" onSubmit={(event) => void handleCreateSchool(event)}>
            <p className="text-sm text-slate-500">
              Registra el nombre visible, un nombre corto para acceso y un correo de contacto.
            </p>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-600">Nombre del colegio</span>
              <Input
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.target.value,
                    slug: current.slug ? current.slug : normalizeSchoolKey(event.target.value)
                  }))
                }
                placeholder="Colegio San José"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-600">Nombre corto para acceso</span>
              <Input
                value={form.slug}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    slug: normalizeSchoolKey(event.target.value)
                  }))
                }
                placeholder="san-jose"
              />
              <p className="mt-2 text-xs text-slate-500">
                Se usará como identificador interno y en accesos del colegio.
              </p>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-600">Correo de contacto</span>
              <Input
                value={form.contactEmail}
                onChange={(event) => setForm((current) => ({ ...current, contactEmail: event.target.value }))}
                placeholder="contacto@colegio.com"
              />
            </label>

            {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateModalOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Crear colegio</Button>
            </div>
          </form>
        </Modal>

        <Modal
          isOpen={isAssignAdminModalOpen}
          onClose={() => setIsAssignAdminModalOpen(false)}
          title="Asignar administrador"
        >
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
              {selectedSchool ? (
                <>
                  Colegio seleccionado: <span className="font-semibold text-ink">{selectedSchool.name}</span>
                </>
              ) : (
                'Selecciona un colegio para continuar.'
              )}
            </div>

            {selectedSchool && !selectedSchool.isActive ? (
              <p className="text-sm font-medium text-amber-700">
                Activa primero el colegio para poder asignarle administradores.
              </p>
            ) : null}

            <form className="space-y-4" onSubmit={(event) => void handleAssignAdmin(event)}>
              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-600">Correo del administrador</span>
                <Input
                  value={adminEmail}
                  onChange={(event) => setAdminEmail(event.target.value)}
                  placeholder="director@colegio.com"
                />
              </label>

              {adminError ? <p className="text-sm font-medium text-rose-600">{adminError}</p> : null}
              {adminSuccess ? <p className="text-sm font-medium text-emerald-600">{adminSuccess}</p> : null}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button type="button" variant="secondary" onClick={() => setIsAssignAdminModalOpen(false)}>
                  Cerrar
                </Button>
                <Button disabled={!selectedSchoolId || !selectedSchool?.isActive} type="submit">
                  Asociar administrador
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      </div>
    </AppShell>
  );
}
