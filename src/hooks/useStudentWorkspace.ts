import { useEffect, useMemo, useState } from 'react';
import { getAcademicCycles } from '../api/academic.api';
import { getMyClasses } from '../api/classes.api';
import type { AcademicCycle, SchoolClass } from '../types/domain';

export function useStudentWorkspace() {
  const [cycleOptions, setCycleOptions] = useState<AcademicCycle[]>([]);
  const [classList, setClassList] = useState<SchoolClass[]>([]);
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');

  async function reloadClasses() {
    const [cyclesResult, classesResult] = await Promise.all([getAcademicCycles(), getMyClasses()]);

    setCycleOptions(cyclesResult);
    setClassList(classesResult);
    setSelectedCycleId((current) => {
      if (current && classesResult.some((item) => item.cycleId === current)) {
        return current;
      }

      return classesResult[0]?.cycleId || cyclesResult[0]?.id || '';
    });
  }

  useEffect(() => {
    void reloadClasses();
  }, []);

  const filteredClassList = useMemo(
    () => classList.filter((schoolClass) => !selectedCycleId || schoolClass.cycleId === selectedCycleId),
    [classList, selectedCycleId]
  );

  useEffect(() => {
    setSelectedClassId((current) => {
      if (!current) {
        return '';
      }

      return filteredClassList.some((item) => item.id === current) ? current : '';
    });
  }, [filteredClassList]);

  const selectedClass = useMemo(
    () => filteredClassList.find((schoolClass) => schoolClass.id === selectedClassId) ?? null,
    [filteredClassList, selectedClassId]
  );

  return {
    cycleOptions,
    classList,
    filteredClassList,
    selectedCycleId,
    setSelectedCycleId,
    selectedClassId,
    setSelectedClassId,
    selectedClass,
    reloadClasses
  };
}
