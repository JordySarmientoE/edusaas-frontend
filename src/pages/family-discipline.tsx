import { useEffect, useMemo, useState } from 'react';
import { getIncidentsByStudent } from '../api/discipline.api';
import { FamilyPageShell } from '../components/family/family-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { useFamilyWorkspace } from '../hooks/useFamilyWorkspace';
import type { Incident } from '../types/domain';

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

export function FamilyDisciplinePage() {
  const PAGE_SIZE = 10;
  const workspace = useFamilyWorkspace();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function load() {
      const targetChildren = workspace.selectedChild ? [workspace.selectedChild] : workspace.children;

      if (targetChildren.length === 0) {
        setIncidents([]);
        return;
      }

      const results = await Promise.all(targetChildren.map((child) => getIncidentsByStudent(child.id)));
      setIncidents(
        results
          .flat()
          .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime())
      );
    }

    void load();
  }, [workspace.children, workspace.selectedChild]);

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      if (selectedStudentId && incident.studentId !== selectedStudentId) {
        return false;
      }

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
  }, [dateFrom, dateTo, incidents, selectedSeverity, selectedStudentId]);

  useEffect(() => {
    setSelectedStudentId((current) => {
      if (!current) {
        return workspace.selectedChildId;
      }

      if (workspace.selectedChildId && workspace.selectedChildId !== current) {
        return workspace.selectedChildId;
      }

      const hasCurrent = workspace.children.some((child) => child.id === current);
      return hasCurrent ? current : '';
    });
  }, [workspace.children, workspace.selectedChildId]);

  useEffect(() => {
    setPage(1);
  }, [workspace.selectedChildId, selectedStudentId, selectedSeverity, dateFrom, dateTo, filteredIncidents.length]);

  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / PAGE_SIZE));
  const paginatedIncidents = useMemo(
    () => filteredIncidents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredIncidents, page]
  );

  const severeCount = filteredIncidents.filter((incident) => incident.severity === 'severe').length;
  const latestIncident = filteredIncidents[0];

  return (
    <FamilyPageShell
      title="Disciplina"
      description="Consulta incidentes y observaciones disciplinarias por hijo."
      childrenOptions={workspace.children}
      selectedChildId={workspace.selectedChildId}
      onChangeChild={workspace.setSelectedChildId}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      onChangeCycle={workspace.setSelectedCycleId}
      classList={workspace.filteredClassList}
      selectedClassId={workspace.selectedClassId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadWorkspace}
    >
      <Card className="space-y-4 p-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-2 text-sm text-slate-600">
            <span className="font-medium text-ink">Alumno</span>
            <Select value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}>
              <option value="">Todos los hijos</option>
              {workspace.children.map((child) => (
                <option key={child.id} value={child.id}>
                  {child.firstName} {child.lastName}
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
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Incidentes visibles</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{filteredIncidents.length}</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-rose-700">Casos graves</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{severeCount}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Último registro</p>
            <p className="mt-2 text-lg font-semibold text-ink">{latestIncident ? formatDate(latestIncident.createdAt) : 'Sin registros'}</p>
          </div>
        </div>
      </Card>

      <Card className="space-y-4 p-4">
        <DataTable
          emptyMessage="No hay incidentes visibles para los filtros seleccionados."
          rows={paginatedIncidents}
          columns={[
            {
              key: 'studentId',
              header: 'Alumno',
              render: (item) => {
                const student = workspace.children.find((child) => child.id === item.studentId);
                return student ? `${student.firstName} ${student.lastName}` : 'Alumno';
              }
            },
            { key: 'createdAt', header: 'Fecha', render: (item) => formatDate(item.createdAt) },
            {
              key: 'severity',
              header: 'Nivel',
              render: (item) => <Badge variant={getSeverityVariant(item.severity)}>{getSeverityLabel(item.severity)}</Badge>
            },
            {
              key: 'description',
              header: 'Detalle',
              render: (item) => (
                <div className="space-y-2">
                  <p className="whitespace-pre-wrap text-slate-700">{item.description}</p>
                  <p className="text-xs text-slate-400">Registrado el {formatDate(item.createdAt)}</p>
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
    </FamilyPageShell>
  );
}
