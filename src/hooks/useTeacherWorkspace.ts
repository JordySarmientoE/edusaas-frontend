import { useEffect, useMemo, useState } from 'react';
import { getAcademicCycles } from '../api/academic.api';
import { getMyClasses } from '../api/classes.api';
import type { AcademicCycle, SchoolClass } from '../types/domain';

const STORAGE_KEY = 'teacher:selectedClassId';
const CYCLE_STORAGE_KEY = 'teacher:selectedCycleId';

export function useTeacherWorkspace() {
  const [classList, setClassList] = useState<SchoolClass[]>([]);
  const [cycles, setCycles] = useState<AcademicCycle[]>([]);
  const [selectedClassId, setSelectedClassId] = useState(() => localStorage.getItem(STORAGE_KEY) ?? '');
  const [selectedCycleId, setSelectedCycleId] = useState(() => localStorage.getItem(CYCLE_STORAGE_KEY) ?? '');
  const [isLoading, setIsLoading] = useState(true);

  async function reloadClasses() {
    setIsLoading(true);
    try {
      const [classResult, cycleResult] = await Promise.all([getMyClasses(), getAcademicCycles()]);
      setClassList(classResult);
      setCycles(cycleResult);
      setSelectedCycleId((current) => {
        if (current && classResult.some((item) => item.cycleId === current)) {
          return current;
        }
        return '';
      });
      setSelectedClassId((current) => {
        const scoped = selectedCycleId ? classResult.filter((item) => item.cycleId === selectedCycleId) : classResult;
        if (current && scoped.some((item) => item.id === current)) {
          return current;
        }
        return '';
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void reloadClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      localStorage.setItem(STORAGE_KEY, selectedClassId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [selectedClassId]);

  useEffect(() => {
    if (selectedCycleId) {
      localStorage.setItem(CYCLE_STORAGE_KEY, selectedCycleId);
    } else {
      localStorage.removeItem(CYCLE_STORAGE_KEY);
    }
  }, [selectedCycleId]);

  const cycleOptions = useMemo(
    () => cycles.filter((cycle) => classList.some((item) => item.cycleId === cycle.id)),
    [classList, cycles]
  );

  const filteredClassList = useMemo(
    () => (selectedCycleId ? classList.filter((item) => item.cycleId === selectedCycleId) : classList),
    [classList, selectedCycleId]
  );

  useEffect(() => {
    setSelectedClassId((current) => {
      if (current && filteredClassList.some((item) => item.id === current)) {
        return current;
      }
      return '';
    });
  }, [filteredClassList]);

  const selectedClass = useMemo(
    () => filteredClassList.find((item) => item.id === selectedClassId) ?? null,
    [filteredClassList, selectedClassId]
  );

  return {
    classList,
    filteredClassList,
    cycleOptions,
    selectedCycleId,
    selectedClassId,
    selectedClass,
    setSelectedCycleId,
    setSelectedClassId,
    reloadClasses,
    isLoading
  };
}
