import axios from 'axios';
import { School } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { theme } = useTheme();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function getRegisterErrorMessage(cause: unknown) {
    if (axios.isAxiosError(cause)) {
      const message = cause.response?.data?.message;

      if (Array.isArray(message) && message.length > 0) {
        return String(message[0]);
      }

      if (typeof message === 'string') {
        return message;
      }
    }

    return 'No pudimos crear tu cuenta. Revisa los datos e intenta otra vez.';
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError('Completa tu nombre y apellido');
      return;
    }

    if (!form.email.trim() || !form.password.trim()) {
      setError('Completa tu correo y contraseña');
      return;
    }

    if (form.password.trim().length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const nextStep = await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phoneNumber: form.phoneNumber.trim() || undefined,
        email: form.email.trim(),
        password: form.password
      });

      navigate(nextStep === 'pending_context' ? '/select-context' : '/');
    } catch (cause) {
      setError(getRegisterErrorMessage(cause));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(var(--color-primary),0.10),_transparent_32%),linear-gradient(180deg,#f8fbff_0%,#eef4fa_100%)] px-5 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-3">
          {theme.logoUrl ? (
            <img
              src={theme.logoUrl}
              alt={theme.schoolName}
              className="h-14 w-14 rounded-3xl object-cover shadow-soft"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-primary to-brand-secondary text-white shadow-soft">
              <School className="h-7 w-7" />
            </div>
          )}
          <div>
            <p className="text-xl font-semibold text-ink">{theme.schoolName}</p>
            <p className="text-sm text-slate-500">Crea tu cuenta personal</p>
          </div>
        </div>

        <Card className="w-full p-8 md:p-10">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-primary">
              Registro
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-ink">Empieza con tu cuenta</h2>
            <p className="mt-2 text-sm text-slate-500">
              Crea tu acceso global y luego elige el colegio o rol con el que quieras ingresar.
            </p>
          </div>

          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                placeholder="Nombres"
                value={form.firstName}
                onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))}
              />
              <Input
                placeholder="Apellidos"
                value={form.lastName}
                onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))}
              />
            </div>

            <Input
              type="tel"
              placeholder="Teléfono (opcional)"
              value={form.phoneNumber}
              onChange={(event) => setForm((current) => ({ ...current, phoneNumber: event.target.value }))}
            />

            <Input
              type="email"
              placeholder="tu.correo@email.com"
              value={form.email}
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            />

            <Input
              type="password"
              placeholder="Crea una contraseña segura"
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            />
            <p className="text-xs text-slate-500">Usa al menos 8 caracteres.</p>

            {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

            <Button className="w-full" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            ¿Ya tienes una cuenta?{' '}
            <Link to="/login" className="font-semibold text-brand-primary">
              Inicia sesión
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
