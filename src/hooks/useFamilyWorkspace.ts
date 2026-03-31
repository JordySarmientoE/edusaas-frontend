import { useEffect, useMemo, useState } from 'react';
import { getAcademicCycles } from '../api/academic.api';
import { getMyClasses } from '../api/classes.api';
import { getLinkedStudents } from '../api/users.api';
import type { AcademicCycle, LinkedStudent, SchoolClass } from '../types/domain';

export function useFamilyWorkspace() {
  const [children, setChildren] = useState<LinkedStudent[]>([]);
  const [cycleOptions, setCycleOptions] = useState<AcademicCycle[]>([]);
  const [classList, setClassList] = useState<SchoolClass[]>([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [selectedCycleId, setSelectedCycleId] = useState('');
  const [selectedClassId, setSelectedClassId] = useState('');

  async function reloadWorkspace() {
    const [childrenResult, cyclesResult, classesResult] = await Promise.all([
      getLinkedStudents(),
      getAcademicCycles(),
      getMyClasses()
    ]);

    setChildren(childrenResult);
    setCycleOptions(cyclesResult);
    setClassList(classesResult);
  }

  useEffect(() => {
    void reloadWorkspace();
  }, []);

  const selectedChild = useMemo(
    () => children.find((item) => item.id === selectedChildId) ?? null,
    [children, selectedChildId]
  );

  const childScopedClasses = useMemo(() => {
    if (!selectedChild) {
      return classList;
    }

    return classList.filter((schoolClass) => selectedChild.classIds.includes(schoolClass.id));
  }, [classList, selectedChild]);

  const visibleCycleOptions = useMemo(() => {
    const classCycleIds = new Set(childScopedClasses.map((item) => item.cycleId));
    const filteredCycles = cycleOptions.filter((cycle) => classCycleIds.has(cycle.id));
    return filteredCycles.length > 0 ? filteredCycles : cycleOptions;
  }, [childScopedClasses, cycleOptions]);

  useEffect(() => {
    setSelectedCycleId((current) => {
      if (current && visibleCycleOptions.some((cycle) => cycle.id === current)) {
        return current;
      }

      return childScopedClasses[0]?.cycleId ?? visibleCycleOptions[0]?.id ?? '';
    });
  }, [childScopedClasses, visibleCycleOptions]);

  const filteredClassList = useMemo(
    () => childScopedClasses.filter((schoolClass) => !selectedCycleId || schoolClass.cycleId === selectedCycleId),
    [childScopedClasses, selectedCycleId]
  );

  useEffect(() => {
    setSelectedClassId((current) => {
      if (!current) {
        return '';
      }

      return filteredClassList.some((item) => item.id === current) ? current : '';
    });
  }, [filteredClassList]);

  return {
    children,
    selectedChild,
    selectedChildId,
    setSelectedChildId,
    cycleOptions: visibleCycleOptions,
    selectedCycleId,
    setSelectedCycleId,
    classList,
    filteredClassList,
    selectedClassId,
    setSelectedClassId,
    selectedClass: filteredClassList.find((schoolClass) => schoolClass.id === selectedClassId) ?? null,
    reloadWorkspace
  };
}
