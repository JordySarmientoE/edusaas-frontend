import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  configureGradeCourse,
  createAcademicGrade,
  getAcademicGrades,
  getCourses,
  getGradeCourseConfigs,
  updateAcademicGrade,
  updateGradeCourseConfig
} from '../api/academic.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import { Select } from '../components/ui/select';
import type { AcademicGrade, Course, GradeCourseConfig, GradeLevel } from '../types/domain';

const PAGE_SIZE = 8;

const levelLabels: Record<GradeLevel, string> = {
  initial: 'Inicial',
  primary: 'Primaria',
  secondary: 'Secundaria'
};

export function SchoolAdminGradesPage() {
  const [grades, setGrades] = useState<AcademicGrade[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [configs, setConfigs] = useState<GradeCourseConfig[]>([]);
  const [selectedGradeId, setSelectedGradeId] = useState('');
  const [gradeSearch, setGradeSearch] = useState('');
  const [gradeStatus, setGradeStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [gradeLevelFilter, setGradeLevelFilter] = useState<'all' | GradeLevel>('all');
  const [page, setPage] = useState(1);
  const [configStatus, setConfigStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [configPage, setConfigPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isEditConfigOpen, setIsEditConfigOpen] = useState(false);
  const [error, setError] = useState('');
  const [gradeForm, setGradeForm] = useState({
    name: '',
    level: 'primary' as GradeLevel,
    order: '1',
    description: ''
  });
  const [configForm, setConfigForm] = useState({
    gradeId: '',
    courseId: '',
    weeklyHours: '',
    order: '1'
  });
  const [editingGradeId, setEditingGradeId] = useState('');
  const [editingConfigId, setEditingConfigId] = useState('');

  async function loadBase() {
    const [gradesResult, coursesResult] = await Promise.all([getAcademicGrades(), getCourses()]);
    setGrades(gradesResult);
    setCourses(coursesResult);
    if (!selectedGradeId && gradesResult[0]) {
      setSelectedGradeId(gradesResult[0].id);
    }
  }

  async function loadConfigs(gradeId: string) {
    if (!gradeId) {
      setConfigs([]);
      return;
    }
    const result = await getGradeCourseConfigs(gradeId);
    setConfigs(result);
  }

  useEffect(() => {
    void loadBase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadConfigs(selectedGradeId);
  }, [selectedGradeId]);

  const filteredGrades = useMemo(() => {
    return grades.filter((grade) => {
      const matchesSearch =
        !gradeSearch.trim() ||
        grade.name.toLowerCase().includes(gradeSearch.toLowerCase()) ||
        (grade.description ?? '').toLowerCase().includes(gradeSearch.toLowerCase());
      const matchesStatus =
        gradeStatus === 'all' ? true : gradeStatus === 'active' ? grade.isActive : !grade.isActive;
      const matchesLevel = gradeLevelFilter === 'all' ? true : grade.level === gradeLevelFilter;
      return matchesSearch && matchesStatus && matchesLevel;
    });
  }, [gradeLevelFilter, gradeSearch, gradeStatus, grades]);

  const filteredConfigs = useMemo(() => {
    return configs.filter((config) => {
      if (configStatus === 'all') {
        return true;
      }
      return configStatus === 'active' ? config.isActive : !config.isActive;
    });
  }, [configStatus, configs]);

  const totalPages = Math.max(1, Math.ceil(filteredGrades.length / PAGE_SIZE));
  const paginatedGrades = useMemo(() => filteredGrades.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [filteredGrades, page]);
  const configTotalPages = Math.max(1, Math.ceil(filteredConfigs.length / PAGE_SIZE));
  const paginatedConfigs = useMemo(
    () => filteredConfigs.slice((configPage - 1) * PAGE_SIZE, configPage * PAGE_SIZE),
    [filteredConfigs, configPage]
  );

  const courseNameById = useMemo(() => new Map(courses.map((course) => [course.id, course.name])), [courses]);

  async function handleCreateGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    await createAcademicGrade({
      name: gradeForm.name.trim(),
      level: gradeForm.level,
      order: Number(gradeForm.order),
      description: gradeForm.description.trim() || undefined
    });

    setGradeForm({ name: '', level: 'primary', order: '1', description: '' });
    setIsCreateOpen(false);
    await loadBase();
    setPage(1);
  }

  async function handleEditGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    await updateAcademicGrade(editingGradeId, {
      name: gradeForm.name.trim(),
      level: gradeForm.level,
      order: Number(gradeForm.order),
      description: gradeForm.description.trim() || undefined
    });

    setIsEditOpen(false);
    setEditingGradeId('');
    await loadBase();
  }

  async function handleConfigureCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!configForm.gradeId || !configForm.courseId) {
      setError('Selecciona un grado y un curso.');
      return;
    }

    await configureGradeCourse(configForm.gradeId, {
      courseId: configForm.courseId,
      weeklyHours: configForm.weeklyHours ? Number(configForm.weeklyHours) : undefined,
      order: configForm.order ? Number(configForm.order) : undefined
    });

    setSelectedGradeId(configForm.gradeId);
    setConfigForm({ gradeId: configForm.gradeId, courseId: '', weeklyHours: '', order: '1' });
    setIsConfigOpen(false);
    await loadConfigs(configForm.gradeId);
    setConfigPage(1);
  }

  async function handleEditConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    await updateGradeCourseConfig(editingConfigId, {
      weeklyHours: configForm.weeklyHours ? Number(configForm.weeklyHours) : undefined,
      order: configForm.order ? Number(configForm.order) : undefined
    });

    setIsEditConfigOpen(false);
    setEditingConfigId('');
    await loadConfigs(selectedGradeId);
  }

  async function handleToggleGrade(item: AcademicGrade) {
    await updateAcademicGrade(item.id, { isActive: !item.isActive });
    await loadBase();
  }

  async function handleToggleConfig(item: GradeCourseConfig) {
    await updateGradeCourseConfig(item.id, { isActive: !item.isActive });
    await loadConfigs(selectedGradeId);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Grados" description="Define los grados del colegio y configura qué cursos corresponden a cada uno.">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant="secondary"
              onClick={() => {
                setError('');
                setConfigForm((current) => ({ ...current, gradeId: selectedGradeId }));
                setIsConfigOpen(true);
              }}
            >
              Configurar cursos
            </Button>
            <Button
              onClick={() => {
                setError('');
                setIsCreateOpen(true);
              }}
            >
              Nuevo grado
            </Button>
          </div>
        </PageHeader>

        <Card className="space-y-4 p-4">
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px_220px]">
            <Input value={gradeSearch} onChange={(event) => setGradeSearch(event.target.value)} placeholder="Busca por nombre o descripción" />
            <Select value={gradeLevelFilter} onChange={(event) => setGradeLevelFilter(event.target.value as 'all' | GradeLevel)}>
              <option value="all">Todos los niveles</option>
              <option value="initial">Inicial</option>
              <option value="primary">Primaria</option>
              <option value="secondary">Secundaria</option>
            </Select>
            <Select value={gradeStatus} onChange={(event) => setGradeStatus(event.target.value as 'all' | 'active' | 'inactive')}>
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </Select>
          </div>

          <DataTable
            emptyMessage="Todavía no hay grados configurados."
            rows={paginatedGrades}
            columns={[
              {
                key: 'grade',
                header: 'Grado',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-slate-500">{item.description || 'Sin descripción'}</p>
                  </div>
                )
              },
              {
                key: 'level',
                header: 'Nivel',
                render: (item) => levelLabels[item.level]
              },
              {
                key: 'order',
                header: 'Orden',
                render: (item) => item.order
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => <Badge variant={item.isActive ? 'success' : 'warning'}>{item.isActive ? 'Activo' : 'Inactivo'}</Badge>
              },
              {
                key: 'actions',
                header: 'Acciones',
                render: (item) => (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setError('');
                        setEditingGradeId(item.id);
                        setGradeForm({
                          name: item.name,
                          level: item.level,
                          order: String(item.order),
                          description: item.description ?? ''
                        });
                        setIsEditOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    <Button variant="secondary" onClick={() => void handleToggleGrade(item)}>
                      {item.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                )
              },
              {
                key: 'selection',
                header: 'Cursos',
                render: (item) => (
                  <Button variant="secondary" onClick={() => setSelectedGradeId(item.id)}>
                    Ver cursos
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
              Total: <span className="font-semibold text-ink">{filteredGrades.length}</span>
            </p>
          </div>
        </Card>

        <Card className="space-y-4 p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink">Cursos por grado</h2>
              <p className="text-sm text-slate-500">
                {selectedGradeId
                  ? `Configuración activa para ${grades.find((grade) => grade.id === selectedGradeId)?.name ?? 'el grado seleccionado'}`
                  : 'Selecciona un grado para ver sus cursos configurados.'}
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={!selectedGradeId}
              onClick={() => {
                setError('');
                setConfigForm((current) => ({ ...current, gradeId: selectedGradeId }));
                setIsConfigOpen(true);
              }}
            >
              Agregar curso al grado
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-[220px]">
            <Select value={configStatus} onChange={(event) => setConfigStatus(event.target.value as 'all' | 'active' | 'inactive')}>
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </Select>
          </div>

          <DataTable
            emptyMessage="Este grado todavía no tiene cursos configurados."
            rows={paginatedConfigs}
            columns={[
              {
                key: 'course',
                header: 'Curso',
                render: (item) => courseNameById.get(item.courseId) ?? item.course?.name ?? 'Curso'
              },
              {
                key: 'hours',
                header: 'Horas semanales',
                render: (item) => item.weeklyHours ?? 'No definidas'
              },
              {
                key: 'required',
                header: 'Tipo',
                render: (item) => <Badge>{item.isRequired ? 'Base' : 'Opcional'}</Badge>
              },
              {
                key: 'order',
                header: 'Orden',
                render: (item) => item.order
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => <Badge variant={item.isActive ? 'success' : 'warning'}>{item.isActive ? 'Activo' : 'Inactivo'}</Badge>
              },
              {
                key: 'actions',
                header: 'Acciones',
                render: (item) => (
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setError('');
                        setEditingConfigId(item.id);
                        setConfigForm({
                          gradeId: selectedGradeId,
                          courseId: item.courseId,
                          weeklyHours: item.weeklyHours ? String(item.weeklyHours) : '',
                          order: String(item.order)
                        });
                        setIsEditConfigOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    <Button variant="secondary" onClick={() => void handleToggleConfig(item)}>
                      {item.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                )
              }
            ]}
          />

          <div className="flex flex-col gap-3 border-t border-slate-200 px-2 pt-3 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Página <span className="font-semibold text-ink">{configPage}</span> de <span className="font-semibold text-ink">{configTotalPages}</span>
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                disabled={configPage <= 1}
                onClick={() => setConfigPage((current) => Math.max(1, current - 1))}
              >
                Anterior
              </Button>
              <Button
                variant="secondary"
                disabled={configPage >= configTotalPages}
                onClick={() => setConfigPage((current) => Math.min(configTotalPages, current + 1))}
              >
                Siguiente
              </Button>
            </div>
            <p>
              Total: <span className="font-semibold text-ink">{filteredConfigs.length}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Nuevo grado">
          <form className="space-y-4" onSubmit={(event) => void handleCreateGrade(event)}>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Nombre del grado"
                value={gradeForm.name}
                onChange={(event) => setGradeForm((current) => ({ ...current, name: event.target.value }))}
              />
              <Select
                value={gradeForm.level}
                onChange={(event) => setGradeForm((current) => ({ ...current, level: event.target.value as GradeLevel }))}
              >
                <option value="initial">Inicial</option>
                <option value="primary">Primaria</option>
                <option value="secondary">Secundaria</option>
              </Select>
              <Input
                placeholder="Orden"
                value={gradeForm.order}
                onChange={(event) => setGradeForm((current) => ({ ...current, order: event.target.value }))}
              />
              <Input
                placeholder="Descripción opcional"
                value={gradeForm.description}
                onChange={(event) => setGradeForm((current) => ({ ...current, description: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar grado</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Editar grado">
          <form className="space-y-4" onSubmit={(event) => void handleEditGrade(event)}>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Nombre del grado"
                value={gradeForm.name}
                onChange={(event) => setGradeForm((current) => ({ ...current, name: event.target.value }))}
              />
              <Select
                value={gradeForm.level}
                onChange={(event) => setGradeForm((current) => ({ ...current, level: event.target.value as GradeLevel }))}
              >
                <option value="initial">Inicial</option>
                <option value="primary">Primaria</option>
                <option value="secondary">Secundaria</option>
              </Select>
              <Input
                placeholder="Orden"
                value={gradeForm.order}
                onChange={(event) => setGradeForm((current) => ({ ...current, order: event.target.value }))}
              />
              <Input
                placeholder="Descripción opcional"
                value={gradeForm.description}
                onChange={(event) => setGradeForm((current) => ({ ...current, description: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsEditOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar cambios</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isConfigOpen} onClose={() => setIsConfigOpen(false)} title="Configurar cursos del grado">
          <form className="space-y-4" onSubmit={(event) => void handleConfigureCourse(event)}>
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}
            <Select
              value={configForm.gradeId}
              onChange={(event) => setConfigForm((current) => ({ ...current, gradeId: event.target.value }))}
            >
              <option value="">Selecciona grado</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.name}
                </option>
              ))}
            </Select>
            <Select
              value={configForm.courseId}
              onChange={(event) => setConfigForm((current) => ({ ...current, courseId: event.target.value }))}
            >
              <option value="">Selecciona curso</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </Select>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Horas semanales"
                value={configForm.weeklyHours}
                onChange={(event) => setConfigForm((current) => ({ ...current, weeklyHours: event.target.value }))}
              />
              <Input
                placeholder="Orden"
                value={configForm.order}
                onChange={(event) => setConfigForm((current) => ({ ...current, order: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsConfigOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar configuración</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isEditConfigOpen} onClose={() => setIsEditConfigOpen(false)} title="Editar curso del grado">
          <form className="space-y-4" onSubmit={(event) => void handleEditConfig(event)}>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
              {courseNameById.get(configForm.courseId) ?? 'Curso seleccionado'}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Horas semanales"
                value={configForm.weeklyHours}
                onChange={(event) => setConfigForm((current) => ({ ...current, weeklyHours: event.target.value }))}
              />
              <Input
                placeholder="Orden"
                value={configForm.order}
                onChange={(event) => setConfigForm((current) => ({ ...current, order: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsEditConfigOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar cambios</Button>
            </div>
          </form>
        </Modal>
      </div>
    </AppShell>
  );
}
