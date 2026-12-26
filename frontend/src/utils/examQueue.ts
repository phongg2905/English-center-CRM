import type { PlacementTestWithDetails } from '../types/placement-test';

export const examQueues = {
  PENDING_SCORE: 'Chờ chấm',
  OVERDUE: 'Quá hạn điểm danh',
  UPCOMING: 'Sắp thi',
} as const;

export type ExamQueue = keyof typeof examQueues;

export function examQueueFor(test: PlacementTestWithDetails, today: string): ExamQueue | null {
  if (test.attendanceStatus === 'PRESENT' && test.overallScore == null) return 'PENDING_SCORE';
  if (test.attendanceStatus !== 'SCHEDULED') return null;
  return test.testDate.split('T')[0] < today ? 'OVERDUE' : 'UPCOMING';
}
