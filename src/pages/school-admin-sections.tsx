import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  createSection,
  getAcademicCycles,
  getAcademicGrades,
  getSectionsByCycle,
  updateSection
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
import type { AcademicCycle, AcademicGrade, GradeLevel, Section } from '../types/domain';

const PAGE_SIZE = 8;

const levelLabels: Record<GradeLevel, string> = {
  initial: 'Inicial',
  primary: 'Primaria',
  secondary: 'Secundaria'
};

export function SchoolAdminSectionsPage() {
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [grades, setGrades] = useState<AcademicGrade[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedGradeId, setSelectedGradeId] = useState('');
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [error, setError] = useState('');
  const [sectionForm, setSectionForm] = useState({
    cycleId: '',
    gradeId: '',
    name: '',
    capacity: ''
  });
  const [editingSectionId, setEditingSectionId] = useState('');

  async function loadBase() {
    const [cyclesResult, gradesResult] = await Promise.all([getAcademicCycles(), getAcademicGrades()]);
    setCycles(cyclesResult);
    setGrades(gradesResult);

    const nextCycleId = selectedCycleId || cyclesResult[0]?.id || '';
    if (!selectedCycleId && nextCycleId) {
      setSelectedCycleId(nextCycleId);
    }
  }

  async function loadSections(cycleId: string, gradeId?: string) {
    if (!cycleId) {
      setSections([]);
      return;
    }

    const result = await getSectionsByCycle(cycleId, gradeId || undefined);
    setSections(result);
  }

  useEffect(() => {
    void loadBase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void loadSections(selectedCycleId, selectedGradeId);
  }, [selectedCycleId, selectedGradeId]);

  const cycleNameById = useMemo(() => new Map(cycles.map((cycle) => [cycle.id, cycle.name])), [cycles]);
  const gradeById = useMemo(() => new Map(grades.map((grade) => [grade.id, grade])), [grades]);

  const totalPages = Math.max(1, Math.ceil(sections.length / PAGE_SIZE));
  const paginatedSections = useMemo(() => sections.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [sections, page]);

  async function handleCreateSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!sectionForm.cycleId || !sectionForm.gradeId) {
      setError('Selecciona un ciclo y un grado.');
      return;
    }

    await createSection(sectionForm.cycleId, {
      gradeId: sectionForm.gradeId,
      name: sectionForm.name.trim(),
      capacity: sectionForm.capacity ? Number(sectionForm.capacity) : undefined
    });

    setSelectedCycleId(sectionForm.cycleId);
    setSelectedGradeId(sectionForm.gradeId);
    setSectionForm((current) => ({ ...current, name: '', capacity: '' }));
    setIsCreateOpen(false);
    await loadSections(sectionForm.cycleId, sectionForm.gradeId);
    setPage(1);
  }

  async function handleEditSection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    await updateSection(editingSectionId, {
      name: sectionForm.name.trim(),
      capacity: sectionForm.capacity ? Number(sectionForm.capacity) : undefined
    });

    setIsEditOpen(false);
    setEditingSectionId('');
    await loadSections(selectedCycleId, selectedGradeId);
  }

  async function handleToggleSection(item: Section) {
    await updateSection(item.id, { isActive: !item.isActive });
    await loadSections(selectedCycleId, selectedGradeId);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <PageHeader title="Secciones" description="Crea grupos por ciclo y grado para organizar estudiantes, cursos y clases.">
          <Button
            onClick={() => {
              setError('');
              setSectionForm((current) => ({
                ...current,
                cycleId: selectedCycleId,
                gradeId: selectedGradeId
              }));
              setIsCreateOpen(true);
            }}
          >
            Nueva sección
          </Button>
        </PageHeader>

        <Card className="grid gap-4 md:grid-cols-2">
          <Select value={selectedCycleId} onChange={(event) => setSelectedCycleId(event.target.value)}>
            <option value="">Filtra por ciclo</option>
            {cycles.map((cycle) => (
              <option key={cycle.id} value={cycle.id}>
                {cycle.name}
              </option>
            ))}
          </Select>
          <Select value={selectedGradeId} onChange={(event) => setSelectedGradeId(event.target.value)}>
            <option value="">Todos los grados</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </Select>
        </Card>

        <Card className="space-y-4 p-4">
          <DataTable
            emptyMessage="Todavía no hay secciones registradas para ese filtro."
            rows={paginatedSections}
            columns={[
              {
                key: 'section',
                header: 'Sección',
                render: (item) => (
                  <div>
                    <p className="font-semibold text-ink">{item.name}</p>
                    <p className="text-slate-500">{gradeById.get(item.gradeId)?.name ?? 'Grado sin nombre'}</p>
                  </div>
                )
              },
              {
                key: 'level',
                header: 'Nivel',
                render: (item) => levelLabels[gradeById.get(item.gradeId)?.level ?? 'primary']
              },
              {
                key: 'cycle',
                header: 'Ciclo',
                render: (item) => cycleNameById.get(item.cycleId) ?? item.cycleId
              },
              {
                key: 'capacity',
                header: 'Capacidad',
                render: (item) => item.capacity ?? 'No definida'
              },
              {
                key: 'status',
                header: 'Estado',
                render: (item) => <Badge variant={item.isActive ? 'success' : 'warning'}>{item.isActive ? 'Activa' : 'Inactiva'}</Badge>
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
                        setEditingSectionId(item.id);
                        setSectionForm({
                          cycleId: item.cycleId,
                          gradeId: item.gradeId,
                          name: item.name,
                          capacity: item.capacity ? String(item.capacity) : ''
                        });
                        setIsEditOpen(true);
                      }}
                    >
                      Editar
                    </Button>
                    <Button variant="secondary" onClick={() => void handleToggleSection(item)}>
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
              Total: <span className="font-semibold text-ink">{sections.length}</span>
            </p>
          </div>
        </Card>

        <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Nueva sección">
          <form className="space-y-4" onSubmit={(event) => void handleCreateSection(event)}>
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}
            <Select
              value={sectionForm.cycleId}
              onChange={(event) => setSectionForm((current) => ({ ...current, cycleId: event.target.value }))}
            >
              <option value="">Selecciona ciclo</option>
              {cycles.map((cycle) => (
                <option key={cycle.id} value={cycle.id}>
                  {cycle.name}
                </option>
              ))}
            </Select>
            <Select
              value={sectionForm.gradeId}
              onChange={(event) => setSectionForm((current) => ({ ...current, gradeId: event.target.value }))}
            >
              <option value="">Selecciona grado</option>
              {grades.map((grade) => (
                <option key={grade.id} value={grade.id}>
                  {grade.name}
                </option>
              ))}
            </Select>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Nombre de la sección"
                value={sectionForm.name}
                onChange={(event) => setSectionForm((current) => ({ ...current, name: event.target.value }))}
              />
              <Input
                placeholder="Capacidad opcional"
                value={sectionForm.capacity}
                onChange={(event) => setSectionForm((current) => ({ ...current, capacity: event.target.value }))}
              />
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" onClick={() => setIsCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit">Guardar sección</Button>
            </div>
          </form>
        </Modal>

        <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Editar sección">
          <form className="space-y-4" onSubmit={(event) => void handleEditSection(event)}>
            {error ? (
              <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600">
                {error}
              </div>
            ) : null}
            <div className="grid gap-3 md:grid-cols-2">
              <Input value={cycleNameById.get(sectionForm.cycleId) ?? ''} disabled />
              <Input value={gradeById.get(sectionForm.gradeId)?.name ?? ''} disabled />
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input
                placeholder="Nombre de la sección"
                value={sectionForm.name}
                onChange={(event) => setSectionForm((current) => ({ ...current, name: event.target.value }))}
              />
              <Input
                placeholder="Capacidad opcional"
                value={sectionForm.capacity}
                onChange={(event) => setSectionForm((current) => ({ ...current, capacity: event.target.value }))}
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
