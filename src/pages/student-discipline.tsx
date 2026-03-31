import { useEffect, useMemo, useState } from 'react';
import { getIncidentsByStudent } from '../api/discipline.api';
import { StudentPageShell } from '../components/student/student-page-shell';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { DataTable } from '../components/ui/data-table';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/select';
import { useAuth } from '../hooks/useAuth';
import { useStudentWorkspace } from '../hooks/useStudentWorkspace';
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

export function StudentDisciplinePage() {
  const PAGE_SIZE = 10;
  const { user } = useAuth();
  const workspace = useStudentWorkspace();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedSeverity, setSelectedSeverity] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!user?.id) {
      setIncidents([]);
      return;
    }

    void getIncidentsByStudent(user.id).then(setIncidents);
  }, [user?.id]);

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
  }, [selectedSeverity, dateFrom, dateTo, filteredIncidents.length]);

  const totalPages = Math.max(1, Math.ceil(filteredIncidents.length / PAGE_SIZE));
  const paginatedIncidents = useMemo(
    () => filteredIncidents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filteredIncidents, page]
  );

  const severeCount = filteredIncidents.filter((incident) => incident.severity === 'severe').length;
  const latestIncident = filteredIncidents[0];

  return (
    <StudentPageShell
      title="Disciplina"
      description="Consulta las observaciones e incidencias disciplinarias registradas para tu cuenta."
      classList={workspace.filteredClassList}
      cycleOptions={workspace.cycleOptions}
      selectedCycleId={workspace.selectedCycleId}
      selectedClassId={workspace.selectedClassId}
      onChangeCycle={workspace.setSelectedCycleId}
      selectedClass={workspace.selectedClass}
      onChangeClass={workspace.setSelectedClassId}
      onReload={workspace.reloadClasses}
    >
      <Card className="space-y-4 p-5">
        <div className="grid gap-4 md:grid-cols-3">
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
          emptyMessage="No hay incidencias registradas para los filtros seleccionados."
          rows={paginatedIncidents}
          columns={[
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
    </StudentPageShell>
  );
}
