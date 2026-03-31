import { Lock, Mail, School } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim()) {
      setError('El correo es requerido');
      return;
    }

    if (!password.trim()) {
      setError('La contraseña es requerida');
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const nextStep = await login(email, password);
      navigate(nextStep === 'pending_context' ? '/select-context' : '/');
    } catch {
      setError('Credenciales incorrectas');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(var(--color-primary),0.10),_transparent_32%),linear-gradient(180deg,#f8fbff_0%,#eef4fa_100%)] px-5 py-10">
      <div className="w-full max-w-md">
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
            <p className="text-sm text-slate-500">Acceso a la plataforma escolar</p>
          </div>
        </div>

        <Card className="w-full p-8 md:p-10">
          <div className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-primary">
              Iniciar sesión
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-ink">Bienvenido de vuelta</h2>
            <p className="mt-2 text-sm text-slate-500">Ingresa tus credenciales para continuar.</p>
          </div>

          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
                <Mail className="h-4 w-4" />
                Correo electrónico
              </span>
              <Input
                type="email"
                placeholder="director@colegio.edu.pe"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-600">
                <Lock className="h-4 w-4" />
                Contraseña
              </span>
              <Input
                type="password"
                placeholder="Ingresa tu contraseña"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}

            <Button className="w-full" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Ingresando...' : 'Iniciar sesión'}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            ¿Aún no tienes cuenta?{' '}
            <Link to="/register" className="font-semibold text-brand-primary">
              Regístrate aquí
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
