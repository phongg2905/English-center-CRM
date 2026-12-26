import type { ClassItem, ScheduleDays } from '../types/academic';
import type { PlacementTestWithDetails } from '../types/placement-test';
import { formatLocalDate, getMondayOfWeek, parseLocalDate } from './date';

const weekdays: Record<ScheduleDays, number[]> = {
  MON_WED_FRI: [1, 3, 5],
  TUE_THU_SAT: [2, 4, 6],
  WEEKEND: [6, 0],
};

export function classesOn(classes: ClassItem[], day: string) {
  const weekday = parseLocalDate(day).getDay();
  return classes.filter(cls =>
    !['PLANNING', 'CANCELLED', 'COMPLETED'].includes(cls.status) &&
    (!cls.startDate || cls.startDate.split('T')[0] <= day) &&
    (!cls.endDate || cls.endDate.split('T')[0] >= day) &&
    weekdays[cls.scheduleDays]?.includes(weekday)
  ).sort((a, b) => compareTimes(a.timeSlot, b.timeSlot));
}

function compareTimes(a: string, b: string) {
  return (a || '').localeCompare(b || '', 'vi', { numeric: true });
}

type Session =
  | { kind: 'class'; item: ClassItem }
  | { kind: 'exam'; item: PlacementTestWithDetails };

export function teachingWeek(today: string, offset: number, classes: ClassItem[], tests: PlacementTestWithDetails[]) {
  const monday = getMondayOfWeek(parseLocalDate(today));
  return ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((label, index) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + offset * 7 + index);
    const day = formatLocalDate(date);
    const sessions: Session[] = classesOn(classes, day).map(item => ({ kind: 'class', item }));
    for (const item of tests) {
      if (item.attendanceStatus !== 'CANCELLED' && item.testDate.split('T')[0] === day) {
        sessions.push({ kind: 'exam', item });
      }
    }
    sessions.sort((a, b) => compareTimes(a.item.timeSlot, b.item.timeSlot));
    return { day, label, sessions };
  });
}
