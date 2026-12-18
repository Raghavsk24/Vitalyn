import { useId } from 'react';
import {
  describeCorrection,
  formatDate,
  formatTime,
  toLocalDateString,
  useAppData,
  useStore,
  type Alert,
  type AlertCall,
  type AlertType,
  type DataStore,
  type IsoDateTime,
} from '../../data';
import { Button, StatusBadge, type Tone } from '@/components';
import { useCallOutcome } from './callService';

export const ALERT_TYPES: Record<AlertType, { label: string; tone: Tone }> = {
  missed_dose: { label: 'Missed dose', tone: 'warning' },
  red_flag: { label: 'Red flag', tone: 'danger' },
};

const CALL_LABELS: Record<AlertCall['status'], string> = {
  mocked: 'Call mocked: no real call was placed.',
  queued: 'Call requested: result not known.',
  failed: 'Call failed. It will not be retried.',
  cooldown: 'No call was placed.',
};

/** What the call function said in this session, for an alert that has no record yet. */
const OUTCOME_LABELS: Record<string, string> = {
  dry_run: 'Dry run: live calls are switched off on the server, so no call was placed.',
  unsupported: 'No call: the record behind this alert does not call for one.',
  unavailable: 'The call service could not be reached. It will try again.',
  unauthenticated: 'The call service could not be reached. It will try again.',
  not_configured: 'Calls are not set up on the server, so no call was placed.',
};

function callSummary({ call, acknowledgedAt }: Alert, outcome?: string): string {
  if (call) return CALL_LABELS[call.status];
  if (acknowledgedAt) return 'No call: acknowledged first.';
  return (outcome && OUTCOME_LABELS[outcome]) || 'No call yet.';
}

export function formatDateTime(value: IsoDateTime): string {
  return `${formatDate(toLocalDateString(new Date(value)))} at ${formatTime(value)}`;
}

function acknowledgeAlert(store: DataStore, id: string) {
  store.update((draft) => {
    const alert = draft.alerts.find((candidate) => candidate.id === id);
    if (alert && !alert.acknowledgedAt) alert.acknowledgedAt = new Date().toISOString();
  });
}

/** One alert: what happened, what became of the call, and acknowledging it. */
export function AlertDetails({ alert }: { alert: Alert }) {
  const store = useStore();
  const { doses } = useAppData();
  const messageId = useId();
  const outcome = useCallOutcome(alert.id);
  const type = ALERT_TYPES[alert.type];
  const dose =
    alert.type === 'missed_dose' ? doses.find((item) => item.id === alert.sourceId) : undefined;

  return (
    <div className="flex min-w-0 flex-col items-start gap-1 break-words">
      <StatusBadge tone={type.tone}>{type.label}</StatusBadge>
      <p id={messageId} className="m-0 font-semibold">
        {alert.message}
      </p>
      <p className="m-0 text-sm text-muted-foreground">
        {dose && <>Due {formatDateTime(dose.dueAt)}. </>}
        Alert raised {formatDateTime(alert.createdAt)}.
      </p>
      {dose?.correction && <p className="m-0 text-sm">{describeCorrection(dose)}</p>}
      <p className="m-0 text-sm">
        {callSummary(alert, outcome)}
        {alert.call?.detail && (
          <span className="block text-muted-foreground">{alert.call.detail}</span>
        )}
      </p>
      {alert.acknowledgedAt ? (
        <p className="m-0 text-sm text-muted-foreground">
          Acknowledged {formatDateTime(alert.acknowledgedAt)}.
        </p>
      ) : (
        <Button
          className="mt-1"
          aria-describedby={messageId}
          onClick={() => acknowledgeAlert(store, alert.id)}
        >
          Acknowledge
        </Button>
      )}
    </div>
  );
}

/** Newest first. */
export function compareByAge(a: Alert, b: Alert): number {
  return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
}
