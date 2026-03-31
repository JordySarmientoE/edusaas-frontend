import { FormEvent, useEffect, useMemo, useState } from 'react';
import { createIncident, deleteIncident, getIncidentsByStudent, updateIncident } from '../api/discipline.api';
import { getClassStudents } from '../api/classes.api';
import { TeacherPageShell } from '../components/teacher/teacher-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { Select } from '../components/ui/select';
import { Card } from '../components/ui/card';
import { Textarea } from '../components/ui/textarea';
import { useTeacherWorkspace } from '../hooks/useTeacherWorkspace';
import type { Incident, User } from '../types/domain';

const dateFormatter = new Intl.DateTimeFormat('es-PE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date);
}

function getSeverityLabel(severity: Incident['severity']) {
  if (severity === 'severe') return 'Grave';
  if (severity === 'moderate') return 'Moderada';
  return 'Leve';
}

function getSeverityVariant(severity: Incident['severity']) {
  if (severity === 'severe') return 'warning';
  if (severity === 'moderate') return 'default';
  return 'success';
}

export function TeacherDisciplinePage() {
  const PAGE_SIZE = 10;
  const workspace = useTeacherWorkspace();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIncidentId, setEditingIncidentId] = useState<string | null>(null);
  const [incidentToDelete, setIncidentToDelete] = useState<Incident | null>(null);
  const [form, setForm] = useState({
    studentId: '',
    severity: 'minor' as 'minor' | 'moderate' | 'severe',
    description: ''
  });

  useEffect(() => {
    async function loadStudents() {
      if (!workspace.selectedClassId) {
        setStudents([]);
        setForm((current) => ({ ...current, studentId: '' }));
        return;
      }

      const result = await getClassStudents(workspace.selectedClassId);
      setStudents(result);
      setSelectedStudentId((current) => (result.some((student) => student.id === current) ? current : ''));
      setForm((current) => ({
        ...current,
        studentId: result.some((student) => student.id === current.studentId) ? current.studentId : ''
      }));
    }

    void loadStudents();
  }, [workspace.selectedClassId]);

  const studentsById = useMemo(() => new Map(students.map((student) => [student.id, student])), [students]);

  useEffect(() => {
    async function loadIncidents() {
      if (students.length === 0) {
        setIncidents([]);
        return;
      }

      if (!selectedStudentId) {
        const results = await Promise.all(students.map((student) => getIncidentsByStudent(student.id)));
        setIncidents(
          results
            .flat()
            .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
        );
        return;
      }

      setIncidents(await getIncidentsByStudent(selectedStudentId));
    }

    void loadIncidents();
  }, [selectedStudentId, students]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      if (selectedSeverity && incident.severity !== selectedSeverity) {
        return false;
      }

      const incidentDate = new Date(incident.createdAt);
      if (dateFrom) {
        const start = new Date(`${dateFrom}T00:00:00`);
        if (incidentDate.getTime() < start.getTime()) {
          return false;
        }
      }

      if (dateTo) {
        const end = new Date(`${dateTo}T23:59:59`);
        if (incidentDate.getTime() > end.getTime()) {
          return false;
        }
      }

      return true;
    });
  }, [dateFrom, dateTo, incidents, selectedSeverity]);

  useEffect(() => {
    setPage(1);
  }, [selectedStudentId, selectedSeverity, dateFrom, dateTo, filteredIncidents.length]);

  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / PAGE_SIZE));
  const paginatedIncidents = useMemo(
    () => filteredIncidents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredIncidents, page]
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = {
      studentId: form.studentId,
      severity: form.severity,
      description: form.description.trim()
    };

    if (editingIncidentId) {
      const updated = await updateIncident(editingIncidentId, {
        severity: payload.severity,
        description: payload.description
      });
      setIncidents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } else {
      const created = await createIncident(payload);
      setIncidents((current) => [created, ...current]);
    }

    setForm({
      studentId: '',
      severity: 'minor',
      description: ''
    });
    setEditingIncidentId(null);
    setIsModalOpen(false);
  }

  async function handleViewIncidents(studentId: string) {
    setIncidents(await getIncidentsByStudent(studentId));
  }

  function handleEditIncident(incident: Incident) {
    setEditingIncidentId(incident.id);
    setForm({
      studentId: incident.studentId,
      severity: incident.severity,
      description: incident.description
    });
    setIsModalOpen(true);
  }

  async function handleDeleteIncident() {
    if (!incidentToDelete) {
      return;
    }

    await deleteIncident(incidentToDelete.id);
    setIncidents((current) => current.filter((item) => item.id !== incidentToDelete.id));
    setIncidentToDelete(null);
  }

  const severeCount = filteredIncidents.filter((incident) => incident.severity === 'severe').length;
  const moderateCount = filteredIncidents.filter((incident) => incident.severity === 'moderate').length;
  const minorCount = filteredIncidents.filter((incident) => incident.severity === 'minor').length;

  return (
    <TeacherPageShell
      title="Disciplina"
      description="Registra incidencias y consulta el historial disciplinario por estudiante."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={async () => {
        await workspace.reloadClasses();
        if (workspace.selectedClassId) {
          setStudents(await getClassStudents(workspace.selectedClassId));
        }
      }}
      actions={
        <Button onClick={() => setIsModalOpen(true)} disabled={!workspace.selectedClassId || students.length === 0}>
          Nuevo incidente
        </Button>
      }
    >
      <Card className="grid gap-4 p-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Alumno</span>
            <Select value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}>
              <option value="">Todos los alumnos</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.firstName} {student.lastName}
                </option>
              ))}
            </Select>
          </label>
          <label className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Severidad</span>
            <Select value={selectedSeverity} onChange={(event) => setSelectedSeverity(event.target.value)}>
              <option value="">Todas</option>
              <option value="minor">Leve</option>
              <option value="moderate">Moderada</option>
              <option value="severe">Grave</option>
            </Select>
          </label>
          <label className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Desde</span>
            <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </label>
          <label className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Hasta</span>
            <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </label>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-emerald-700">Leves</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{minorCount}</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-amber-700">Moderadas</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{moderateCount}</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-rose-700">Graves</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{severeCount}</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-4">
        <DataTable
          emptyMessage="No hay incidentes para los filtros seleccionados."
          rows={paginatedIncidents}
          columns={[
            {
              key: 'studentId',
              header: 'Alumno',
              render: (item) => (
                <button
                  className="font-semibold text-brand-primary"
                  onClick={() => void handleViewIncidents(item.studentId)}
                  type="button"
                >
                  {studentsById.get(item.studentId)
                    ? `${studentsById.get(item.studentId)?.firstName} ${studentsById.get(item.studentId)?.lastName}`
                    : item.studentId}
                </button>
              )
            },
            {
              key: 'severity',
              header: 'Severidad',
              render: (item) => (
                <Badge variant={getSeverityVariant(item.severity)}>
                  {getSeverityLabel(item.severity)}
                </Badge>
              )
            },
            { key: 'createdAt', header: 'Fecha', render: (item) => formatDate(item.createdAt) },
            {
              key: 'description',
              header: 'Descripción',
              render: (item) => <p className="max-w-xl whitespace-pre-wrap text-slate-700">{item.description}</p>
            },
            {
              key: 'actions',
              header: 'Acciones',
              render: (item) => (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => handleEditIncident(item)}>
                    Editar
                  </Button>
                  <Button variant="secondary" onClick={() => setIncidentToDelete(item)}>
                    Eliminar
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
            Total: <span className="font-semibold text-ink">{filteredIncidents.length}</span>
          </p>
        </div>
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingIncidentId(null);
          setForm({ studentId: '', severity: 'minor', description: '' });
        }}
        title={editingIncidentId ? 'Editar incidente' : 'Registrar incidente'}
      >
        <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <Select
            value={form.studentId}
            onChange={(event) => setForm((current) => ({ ...current, studentId: event.target.value }))}
            disabled={Boolean(editingIncidentId)}
          >
            <option value="">Selecciona un alumno</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.firstName} {student.lastName} - {student.email}
              </option>
            ))}
          </Select>
          <Select
            value={form.severity}
            onChange={(event) =>
              setForm((current) => ({ ...current, severity: event.target.value as typeof current.severity }))
            }
          >
            <option value="minor">Leve</option>
            <option value="moderate">Moderada</option>
            <option value="severe">Grave</option>
          </Select>
          <Textarea
            placeholder="Describe el incidente y el contexto para que alumno y padre lo entiendan mejor."
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!form.studentId || !form.description.trim()}>
              {editingIncidentId ? 'Guardar cambios' : 'Guardar incidente'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(incidentToDelete)}
        onClose={() => setIncidentToDelete(null)}
        title="Eliminar incidente"
      >
        <div className="space-y-5">
          <p className="text-sm text-slate-600">
            Esta acción quitará el incidente del historial disciplinario del alumno y ya no será visible para familia ni estudiante.
          </p>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            {incidentToDelete?.description}
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIncidentToDelete(null)}>
              Cancelar
            </Button>
            <Button type="button" onClick={() => void handleDeleteIncident()}>
              Eliminar incidente
            </Button>
          </div>
        </div>
      </Modal>
    </TeacherPageShell>
  );
}
