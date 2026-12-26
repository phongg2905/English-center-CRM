import { AlertTriangle } from 'lucide-react';
import type { ShiftSlotAvailability } from '../../types/placement-test';

interface ShiftCapacityAlertProps {
  slots: ShiftSlotAvailability[];
  onSelect: (shift: { date: string; room: string; timeSlot: string }) => void;
}

export function ShiftCapacityAlert({ slots, onSelect }: ShiftCapacityAlertProps) {
  const full = slots.filter(slot => slot.isFull || slot.totalBooked >= slot.maxCapacity);
  if (!full.length) return null;

  return (
    <details className="pt-full-shifts">
      <summary><AlertTriangle size={15} /> {full.length} ca thi đã đầy trong tuần</summary>
      <div>
        {full.map(({ testDate, timeSlot, room, totalBooked, maxCapacity }) => (
          <button key={[testDate, timeSlot, room].join('|')} type="button"
            onClick={() => onSelect({ date: testDate, timeSlot, room })}>
            {testDate.split('-').reverse().join('/')} · {timeSlot} · {room} ({totalBooked}/{maxCapacity})
          </button>
        ))}
      </div>
    </details>
  );
}
