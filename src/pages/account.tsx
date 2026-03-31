import { ImagePlus, KeyRound, LogOut, PencilLine, Save, School, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { changeMyPassword, getMyFamilyLinks, getMyProfile, removeMyAvatar, updateMyProfile, uploadMyAvatar } from '../api/users.api';
import { AppShell } from '../components/layout/app-shell';
import { UserAvatar } from '../components/ui/avatar';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { useAuth } from '../hooks/useAuth';
import { getRoleLabel } from '../lib/role-labels';
import type { FamilyLinks, UserProfile } from '../types/domain';

export function AccountPage() {
  const { activeMembership, logout, memberships, updateCurrentUser, user } = useAuth();
  const roleLabel = getRoleLabel(user?.role);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [familyLinks, setFamilyLinks] = useState<FamilyLinks>({ parents: [], children: [] });
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: ''
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const accessLabel = activeMembership?.schoolName
    ? `${roleLabel} en ${activeMembership.schoolName}`
    : user?.role === 'super_admin'
      ? 'Acceso global de plataforma'
      : 'Sin contexto seleccionado';

  useEffect(() => {
    async function loadProfile() {
      const [result, relations] = await Promise.all([
        getMyProfile(),
        user?.role === 'student' || user?.role === 'parent'
          ? getMyFamilyLinks()
          : Promise.resolve({ parents: [], children: [] })
      ]);
      setProfile(result);
      setFamilyLinks(relations);
      setForm({
        firstName: result.firstName,
        lastName: result.lastName,
        phoneNumber: result.phoneNumber ?? ''
      });
    }

    void loadProfile();
  }, [user?.role]);

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Nombres y apellidos no pueden quedar vacíos.');
      return;
    }

    setIsSaving(true);

    try {
      const updated = await updateMyProfile({
        firstName: form.firstName,
        lastName: form.lastName,
        phoneNumber: form.phoneNumber || null
      });
      setProfile(updated);
      updateCurrentUser({
        avatarUrl: updated.avatarUrl
      });
      setForm({
        firstName: updated.firstName,
        lastName: updated.lastName,
        phoneNumber: updated.phoneNumber ?? ''
      });
      setIsEditing(false);
      setMessage('Tu información fue actualizada correctamente.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUploadAvatar(file?: File | null) {
    if (!file) {
      return;
    }

    setError('');
    setMessage('');
    setIsUploadingAvatar(true);

    try {
      const updated = await uploadMyAvatar(file);
      setProfile(updated);
      updateCurrentUser({ avatarUrl: updated.avatarUrl });
      setMessage('Tu foto de perfil fue actualizada correctamente.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo subir la foto de perfil.');
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setError('');
    setMessage('');
    setIsUploadingAvatar(true);

    try {
      const updated = await removeMyAvatar();
      setProfile(updated);
      updateCurrentUser({ avatarUrl: updated.avatarUrl });
      setMessage('Tu foto de perfil fue eliminada correctamente.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo quitar la foto de perfil.');
    } finally {
      setIsUploadingAvatar(false);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError('Completa los tres campos para cambiar la contraseña.');
      return;
    }

    if (passwordForm.newPassword.length < 8) {
      setPasswordError('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setIsChangingPassword(true);

    try {
      const result = await changeMyPassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword
      });
      setPasswordMessage(result.message);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    } catch (cause) {
      const nextError =
        cause instanceof Error ? cause.message : 'No se pudo actualizar la contraseña.';
      setPasswordError(nextError);
    } finally {
      setIsChangingPassword(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Tu cuenta" description="Revisa tu información y el acceso con el que ingresaste.">
          <Button variant="secondary" className="gap-2" onClick={() => void logout()}>
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </PageHeader>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_0.9fr]">
          <Card className="space-y-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                Información personal
              </p>
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <UserAvatar
                  src={profile?.avatarUrl ?? user?.avatarUrl}
                  name={profile ? `${profile.firstName} ${profile.lastName}` : user?.email ?? 'Usuario'}
                  className="h-20 w-20 rounded-[28px]"
                />
                <div>
                  <h2 className="text-2xl font-semibold text-ink">
                    {profile ? `${profile.firstName} ${profile.lastName}` : user?.email ?? 'Sin sesión activa'}
                  </h2>
                  <p className="mt-2 text-sm text-slate-500">
                    Esta cuenta te permite entrar con distintos roles y colegios según tus accesos disponibles.
                  </p>
                </div>
              </div>
            </div>

            {message ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {message}
              </div>
            ) : null}

            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-brand-primary/10 p-3 text-brand-primary">
                    <UserRound className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Correo</p>
                    <p className="text-sm text-slate-500">{profile?.email ?? user?.email ?? 'No disponible'}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-brand-primary/10 p-3 text-brand-primary">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Rol actual</p>
                    <p className="text-sm text-slate-500">{roleLabel}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white/80 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Foto de perfil</p>
                  <h3 className="mt-2 text-xl font-semibold text-ink">Avatar visible en la plataforma</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-ink transition hover:border-brand-primary hover:text-brand-primary">
                    <ImagePlus className="h-4 w-4" />
                    {isUploadingAvatar ? 'Subiendo...' : 'Subir foto'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/jpg"
                      className="hidden"
                      disabled={isUploadingAvatar}
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        void handleUploadAvatar(file);
                        event.target.value = '';
                      }}
                    />
                  </label>
                  <Button
                    variant="secondary"
                    className="gap-2"
                    disabled={isUploadingAvatar || !(profile?.avatarUrl ?? user?.avatarUrl)}
                    onClick={() => void handleRemoveAvatar()}
                  >
                    <Trash2 className="h-4 w-4" />
                    Quitar foto
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-slate-200 bg-white/80 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Editar perfil</p>
                  <h3 className="mt-2 text-xl font-semibold text-ink">Datos básicos</h3>
                </div>
                <Button variant="secondary" className="gap-2" onClick={() => setIsEditing((current) => !current)}>
                  <PencilLine className="h-4 w-4" />
                  {isEditing ? 'Cancelar edición' : 'Editar datos'}
                </Button>
              </div>

              {isEditing ? (
                <form className="mt-5 grid gap-4 md:grid-cols-2" onSubmit={(event) => void handleSaveProfile(event)}>
                  <label className="space-y-2">
                    <span className="text-sm font-medium text-slate-600">Nombres</span>
                    <Input
                      value={form.firstName}
                      onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))}
                      placeholder="Nombres"
                    />
                  </label>

                  <label className="space-y-2">
                    <span className="text-sm font-medium text-slate-600">Apellidos</span>
                    <Input
                      value={form.lastName}
                      onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))}
                      placeholder="Apellidos"
                    />
                  </label>

                  <label className="space-y-2 md:col-span-2">
                    <span className="text-sm font-medium text-slate-600">Teléfono</span>
                    <Input
                      value={form.phoneNumber}
                      onChange={(event) => setForm((current) => ({ ...current, phoneNumber: event.target.value }))}
                      placeholder="Opcional"
                    />
                  </label>

                  <div className="md:col-span-2 flex justify-end">
                    <Button type="submit" className="gap-2" disabled={isSaving}>
                      <Save className="h-4 w-4" />
                      {isSaving ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="mt-5 grid gap-4 md:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Nombres</p>
                    <p className="mt-2 text-sm font-medium text-ink">{profile?.firstName ?? '-'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Apellidos</p>
                    <p className="mt-2 text-sm font-medium text-ink">{profile?.lastName ?? '-'}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Teléfono</p>
                    <p className="mt-2 text-sm font-medium text-ink">{profile?.phoneNumber || 'No registrado'}</p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          <div className="space-y-6">
            <Card className="space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Acceso actual</p>
                <h2 className="mt-3 text-2xl font-semibold text-ink">{accessLabel}</h2>
                <p className="mt-2 text-sm text-slate-500">
                  {user?.role === 'super_admin'
                    ? 'Estás trabajando con permisos globales de plataforma.'
                    : activeMembership?.schoolName
                      ? 'Este acceso define el menú y las acciones que ves ahora mismo.'
                      : 'Aún no hay un colegio activo para esta sesión.'}
                </p>
              </div>

              <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-brand-primary/10 p-3 text-brand-primary">
                    <School className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-ink">Colegios o accesos disponibles</p>
                    <p className="text-sm text-slate-500">
                      {memberships.length > 0
                        ? `${memberships.length} acceso${memberships.length === 1 ? '' : 's'} disponible${memberships.length === 1 ? '' : 's'}`
                        : 'Acceso de plataforma sin colegio asociado'}
                    </p>
                  </div>
                </div>
              </div>

              {user?.role === 'student' && familyLinks.parents.length > 0 ? (
                <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Familia</p>
                  <h3 className="mt-3 text-lg font-semibold text-ink">Padres o tutores vinculados</h3>
                  <div className="mt-4 space-y-3">
                    {familyLinks.parents.map((parent) => (
                      <div key={parent.id} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-sm font-semibold text-ink">{parent.firstName} {parent.lastName}</p>
                        <p className="mt-1 text-sm text-slate-500">{parent.email}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {user?.role === 'parent' && familyLinks.children.length > 0 ? (
                <div className="rounded-[24px] border border-slate-200 bg-slate-50/70 p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Familia</p>
                  <h3 className="mt-3 text-lg font-semibold text-ink">Hijos vinculados</h3>
                  <div className="mt-4 space-y-3">
                    {familyLinks.children.map((child) => (
                      <div key={child.id} className="rounded-2xl border border-slate-200 bg-white px-4 py-3">
                        <p className="text-sm font-semibold text-ink">{child.firstName} {child.lastName}</p>
                        <p className="mt-1 text-sm text-slate-500">{child.email}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </Card>

            <Card className="space-y-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">Acciones</p>
                <h3 className="mt-3 text-xl font-semibold text-ink">Seguridad y sesión</h3>
              </div>

              {passwordMessage ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {passwordMessage}
                </div>
              ) : null}

              {passwordError ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                  {passwordError}
                </div>
              ) : null}

              <form className="space-y-5 rounded-[24px] border border-slate-200 bg-slate-50/70 p-5" onSubmit={(event) => void handleChangePassword(event)}>
                <div className="flex items-start gap-3">
                  <div className="rounded-2xl bg-slate-100 p-3 text-slate-500">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-ink">Cambio de contraseña</p>
                    <p className="text-sm leading-7 text-slate-500">
                      Por seguridad te pedimos tu contraseña actual antes de guardar la nueva.
                    </p>
                  </div>
                </div>

                <label className="space-y-2">
                  <span className="text-sm font-medium text-slate-600">Contraseña actual</span>
                  <Input
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(event) => setPasswordForm((current) => ({ ...current, currentPassword: event.target.value }))}
                    placeholder="Ingresa tu contraseña actual"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-medium text-slate-600">Nueva contraseña</span>
                  <Input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(event) => setPasswordForm((current) => ({ ...current, newPassword: event.target.value }))}
                    placeholder="Mínimo 8 caracteres"
                  />
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-medium text-slate-600">Confirmar nueva contraseña</span>
                  <Input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(event) => setPasswordForm((current) => ({ ...current, confirmPassword: event.target.value }))}
                    placeholder="Repite la nueva contraseña"
                  />
                </label>

                <div className="flex justify-end">
                  <Button type="submit" className="gap-2" disabled={isChangingPassword}>
                    <KeyRound className="h-4 w-4" />
                    {isChangingPassword ? 'Actualizando...' : 'Actualizar contraseña'}
                  </Button>
                </div>
              </form>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
