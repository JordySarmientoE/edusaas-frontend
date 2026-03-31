import axios from 'axios';
import { FormEvent, useEffect, useState } from 'react';
import { getSchoolConfig, getThemeForUser, updateSchoolConfig, uploadSchoolLogo } from '../api/school-config.api';
import { AppShell } from '../components/layout/app-shell';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import { useAuth } from '../hooks/useAuth';
import type { SchoolConfig } from '../types/domain';

function rgbStringToHex(value: string) {
  const [r, g, b] = value.split(' ').map(Number);
  const toHex = (channel: number) => channel.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToRgbString(value: string) {
  const normalized = value.replace('#', '');
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) {
      return message[0] ?? fallback;
    }
    if (typeof message === 'string') {
      return message;
    }
  }

  return fallback;
}

const scaleLabels = {
  numeric_20: 'Numérica sobre 20',
  numeric_10: 'Numérica sobre 10',
  literal: 'Literal'
} as const;

export function SchoolAdminSettingsPage() {
  const { user } = useAuth();
  const [themeConfig, setThemeConfig] = useState<Awaited<ReturnType<typeof getThemeForUser>> | null>(null);
  const [config, setConfig] = useState<SchoolConfig | null>(null);
  const [form, setForm] = useState({
    principalName: '',
    gradingScale: 'numeric_20' as SchoolConfig['gradingScale'],
    schoolRules: '',
    primaryColor: '#1c7ed6',
    secondaryColor: '#0ea5e9'
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  async function loadConfig() {
    if (!user) {
      return;
    }

    const [themeResult, configResult] = await Promise.all([getThemeForUser(user), getSchoolConfig()]);
    setThemeConfig(themeResult);
    setConfig(configResult);
    setForm({
      principalName: configResult.principalName ?? '',
      gradingScale: configResult.gradingScale,
      schoolRules: configResult.schoolRules ?? '',
      primaryColor: rgbStringToHex(configResult.primaryColor),
      secondaryColor: rgbStringToHex(configResult.secondaryColor)
    });
  }

  useEffect(() => {
    void loadConfig();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setMessage('');

    try {
      const updated = await updateSchoolConfig({
        principalName: form.principalName.trim() || undefined,
        gradingScale: form.gradingScale,
        schoolRules: form.schoolRules.trim(),
        primaryColor: hexToRgbString(form.primaryColor),
        secondaryColor: hexToRgbString(form.secondaryColor)
      });

      setConfig(updated);
      if (user) {
        const themeResult = await getThemeForUser(user);
        setThemeConfig(themeResult);
      }
      setMessage('La configuración del colegio se guardó correctamente.');
    } catch (nextError) {
      setError(getErrorMessage(nextError, 'No se pudo guardar la configuración.'));
    }
  }

  async function handleUploadLogo() {
    if (!logoFile) {
      setError('Selecciona un archivo de logo antes de subirlo.');
      setMessage('');
      return;
    }

    setError('');
    setMessage('');
    setIsUploadingLogo(true);

    try {
      const result = await uploadSchoolLogo(logoFile);
      setConfig((current) => (current ? { ...current, logoUrl: result.logoUrl } : current));
      setLogoFile(null);

      if (user) {
        const themeResult = await getThemeForUser(user);
        setThemeConfig(themeResult);
      }

      setMessage('El logo del colegio se actualizó correctamente.');
    } catch (nextError) {
      setError(getErrorMessage(nextError, 'No se pudo subir el logo del colegio.'));
    } finally {
      setIsUploadingLogo(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Configuración del colegio" description="Personaliza cómo se presenta el colegio y define parámetros académicos básicos.">
          <Button type="submit" form="school-config-form">
            Guardar cambios
          </Button>
        </PageHeader>

        {message ? (
          <Card className="border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-700">
            {message}
          </Card>
        ) : null}

        {error ? (
          <Card className="border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-700">
            {error}
          </Card>
        ) : null}

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
          <Card className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Vista previa</p>
              <h2 className="mt-2 text-xl font-semibold text-ink">Identidad institucional</h2>
              <p className="mt-1 text-sm text-slate-500">Así se refleja actualmente la configuración principal del colegio.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Nombre visible</p>
                <p className="mt-3 text-2xl font-semibold text-ink">{themeConfig?.schoolName ?? 'No definido'}</p>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Dirección</p>
                <p className="mt-3 text-2xl font-semibold text-ink">{config?.principalName || 'No definido'}</p>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Escala de notas</p>
                <p className="mt-3 text-2xl font-semibold text-ink">{config ? scaleLabels[config.gradingScale] : 'No definida'}</p>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-slate-50/80 p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Logo</p>
                {config?.logoUrl ? (
                  <div className="mt-3 flex items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-2">
                      <img src={config.logoUrl} alt="Logo del colegio" className="max-h-full max-w-full object-contain" />
                    </div>
                    <p className="text-xl font-semibold text-ink">Configurado</p>
                  </div>
                ) : (
                  <p className="mt-3 text-2xl font-semibold text-ink">Pendiente</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[24px] border border-slate-200 bg-white p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Color primario</p>
                <div className="mt-4 flex items-center gap-4">
                  <span className="h-12 w-12 rounded-2xl border border-slate-200" style={{ backgroundColor: form.primaryColor }} />
                  <div>
                    <p className="font-semibold text-ink">{form.primaryColor.toUpperCase()}</p>
                    <p className="text-sm text-slate-500">{config?.primaryColor ?? '28 126 214'}</p>
                  </div>
                </div>
              </div>
              <div className="rounded-[24px] border border-slate-200 bg-white p-5">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Color secundario</p>
                <div className="mt-4 flex items-center gap-4">
                  <span className="h-12 w-12 rounded-2xl border border-slate-200" style={{ backgroundColor: form.secondaryColor }} />
                  <div>
                    <p className="font-semibold text-ink">{form.secondaryColor.toUpperCase()}</p>
                    <p className="text-sm text-slate-500">{config?.secondaryColor ?? '14 165 233'}</p>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <form id="school-config-form" className="space-y-5" onSubmit={(event) => void handleSubmit(event)}>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Edición</p>
                <h2 className="mt-2 text-xl font-semibold text-ink">Ajustes principales</h2>
                <p className="mt-1 text-sm text-slate-500">Actualiza la dirección, colores y lineamientos visibles del colegio.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Director o directora</label>
                <Input
                  placeholder="Nombre del director"
                  value={form.principalName}
                  onChange={(event) => setForm((current) => ({ ...current, principalName: event.target.value }))}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Escala de notas</label>
                <Select
                  value={form.gradingScale}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      gradingScale: event.target.value as SchoolConfig['gradingScale']
                    }))
                  }
                >
                  <option value="numeric_20">Numérica sobre 20</option>
                  <option value="numeric_10">Numérica sobre 10</option>
                  <option value="literal">Literal</option>
                </Select>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Color primario</label>
                  <Input
                    type="color"
                    className="h-14 p-2"
                    value={form.primaryColor}
                    onChange={(event) => setForm((current) => ({ ...current, primaryColor: event.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-slate-700">Color secundario</label>
                  <Input
                    type="color"
                    className="h-14 p-2"
                    value={form.secondaryColor}
                    onChange={(event) => setForm((current) => ({ ...current, secondaryColor: event.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Normas del colegio</label>
                <textarea
                  className="min-h-[180px] w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10"
                  placeholder="Escribe lineamientos, normas o indicaciones visibles para la institución."
                  value={form.schoolRules}
                  onChange={(event) => setForm((current) => ({ ...current, schoolRules: event.target.value }))}
                />
              </div>

              <div className="space-y-4 rounded-[24px] border border-slate-200 bg-slate-50/80 p-4">
                <div>
                  <p className="text-sm font-medium text-slate-700">Logo institucional</p>
                  <p className="mt-1 text-sm text-slate-500">
                    Sube un logo para reflejarlo en accesos, contexto y navegación del colegio.
                  </p>
                </div>

                <div className="flex flex-col gap-4 md:flex-row md:items-center">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
                    {logoFile ? (
                      <img src={URL.createObjectURL(logoFile)} alt="Vista previa del logo" className="max-h-full max-w-full object-contain" />
                    ) : config?.logoUrl ? (
                      <img src={config.logoUrl} alt="Logo actual del colegio" className="max-h-full max-w-full object-contain" />
                    ) : (
                      <span className="text-xs text-slate-400">Sin logo</span>
                    )}
                  </div>

                  <div className="flex-1 space-y-3">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(event) => setLogoFile(event.target.files?.[0] ?? null)}
                      className="block w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"
                    />
                    <div className="flex justify-end">
                      <Button type="button" variant="secondary" onClick={() => void handleUploadLogo()} disabled={isUploadingLogo || !logoFile}>
                        {isUploadingLogo ? 'Subiendo...' : 'Subir logo'}
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
