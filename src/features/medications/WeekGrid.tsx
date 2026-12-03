import { formatDate, formatTime, SLOTS, type Dose } from '../../data';
import { Card, StatusBadge } from '@/components';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SLOT_LABELS } from './labels';
import { buildWeek } from './schedule';

export interface WeekGridProps {
  doses: readonly Dose[];
  now: Date;
}

/** Tighter than the default and wrapping, so three columns fit on a phone. */
const CELL = 'px-1.5 py-2 align-top whitespace-normal';

/** Today and the six days after it, one row per day, with the status of each dose. */
export function WeekGrid({ doses, now }: WeekGridProps) {
  return (
    <Card title="Next 7 days">
      <Table className="text-sm">
        <TableCaption className="sr-only">
          Doses for the next 7 days, by morning and evening
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className="h-auto px-1.5 py-1">
              Day
            </TableHead>
            {SLOTS.map((slot) => (
              <TableHead key={slot} scope="col" className="h-auto px-1.5 py-1">
                {SLOT_LABELS[slot]}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {buildWeek(doses, now).map((day, index) => (
            <TableRow
              key={day.date}
              aria-current={index === 0 ? 'date' : undefined}
              className="aria-[current=date]:bg-accent"
            >
              <TableHead scope="row" className={`${CELL} h-auto font-semibold`}>
                {index === 0 && <span className="block">Today </span>}
                {formatDate(day.date)}
              </TableHead>
              {SLOTS.map((slot) => (
                <TableCell key={slot} className={CELL}>
                  {day.doses[slot].length === 0 ? (
                    <span className="text-muted-foreground">No dose</span>
                  ) : (
                    <ul className="m-0 flex list-none flex-col gap-2 p-0">
                      {day.doses[slot].map((dose) => (
                        <li key={dose.id}>
                          <span className="block font-medium break-words">
                            {dose.medicationName}
                          </span>{' '}
                          <span className="text-muted-foreground">{formatTime(dose.dueAt)}</span>{' '}
                          <StatusBadge status={dose.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  );
}
