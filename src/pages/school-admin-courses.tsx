import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createCourse, getCourses, updateCourse } from '../api/academic.api';
import { AppShell } from '../components/layout/app-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import type { Course } from '../types/domain';

const PAGE_SIZE = 8;

export function SchoolAdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [courseForm, setCourseForm] = useState({
    name: '',
    code: '',
    area: ''
  });
  const [editingCourseId, setEditingCourseId] = useState('');

  async function loadCourses() {
    const result = await getCourses();
    setCourses(result);
  }

  useEffect(() => {
    void loadCourses();
  }, []);

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) {
      return courses;
    }

    return courses.filter((course) =>
      [course.name, course.code, course.area].some((value) => value?.toLowerCase().includes(term))
    );
  }, [courses, search]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const paginatedCourses = useMemo(
    () => filteredCourses.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredCourses, page]
  );

  async function handleCreateCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await createCourse({
      name: courseForm.name.trim(),
      code: courseForm.code.trim() || undefined,
      area: courseForm.area.trim() || undefined
    });

    setCourseForm({ name: '', code: '', area: '' });
    setIsCreateOpen(false);
    await loadCourses();
    setPage(1);
  }

  async function handleEditCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    await updateCourse(editingCourseId, {
      name: courseForm.name.trim(),
      code: courseForm.code.trim() || undefined,
      area: courseForm.area.trim() || undefined
    });

    setCourseForm({ name: '', code: '', area: '' });
    setEditingCourseId('');
    setIsEditOpen(false);
    await loadCourses();
  }

  async function handleToggleCourse(item: Course) {
    await updateCourse(item.id, { isActive: !item.isActive });
    await loadCourses();
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Cursos" description="Gestiona el catálogo de cursos que el colegio puede usar en sus grados y secciones.">
          <Button onClick={() => setIsCreateOpen(true)}>Nuevo curso</Button>
        </PageHeader>

        <Card className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Busca por nombre, código o área" />
          <Button variant="secondary" onClick={() => setPage(1)}>Aplicar</Button>
        </Card>

        <Card className="space-y-4 p-4">
          <DataTable
            emptyMessage="Todavía no hay cursos registrados."
            rows={paginatedCourses}
            columns={[
              {
                key: 'course',
                header: 'Curso',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-slate-500">{item.area || 'Sin área definida'}</p>
                  </div>
                )
              },
              {
                key: 'code',
                header: 'Código',
                render: (item) => item.code || 'Sin código'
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
                        setEditingCourseId(item.id);
                        setCourseForm({
                          name: item.name,
                          code: item.code ?? '',
                          area: item.area ?? ''
                        });
                        setIsEditOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    <Button variant="secondary" onClick={() => void handleToggleCourse(item)}>
                      {item.isActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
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
              Total: <span className="font-semibold text-ink">{filteredCourses.length}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Nuevo curso">
          <form className="space-y-4" onSubmit={(event) => void handleCreateCourse(event)}>
            <Input
              placeholder="Nombre del curso"
              value={courseForm.name}
              onChange={(event) => setCourseForm((current) => ({ ...current, name: event.target.value }))}
            />
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Código opcional"
                value={courseForm.code}
                onChange={(event) => setCourseForm((current) => ({ ...current, code: event.target.value }))}
              />
              <Input
                placeholder="Área opcional"
                value={courseForm.area}
                onChange={(event) => setCourseForm((current) => ({ ...current, area: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar curso</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Editar curso">
          <form className="space-y-4" onSubmit={(event) => void handleEditCourse(event)}>
            <Input
              placeholder="Nombre del curso"
              value={courseForm.name}
              onChange={(event) => setCourseForm((current) => ({ ...current, name: event.target.value }))}
            />
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Código opcional"
                value={courseForm.code}
                onChange={(event) => setCourseForm((current) => ({ ...current, code: event.target.value }))}
              />
              <Input
                placeholder="Área opcional"
                value={courseForm.area}
                onChange={(event) => setCourseForm((current) => ({ ...current, area: event.target.value }))}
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
      </div>
    </AppShell>
  );
}
