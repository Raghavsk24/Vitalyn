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

export const ALERT_TYPES: Record<AlertType, { label: string; tone: Tone }> = {
  missed_dose: { label: 'Missed dose', tone: 'warning' },
  red_flag: { label: 'Red flag', tone: 'danger' },
};

const CALL_LABELS: Record<AlertCall['status'], string> = {
  mocked: 'Call mocked: no real call was placed.',
  queued: 'Call requested: result not known.',
  failed: 'Call failed. It will not be retried.',
  cooldown: 'No call: held back by the cooldown.',
};

function callSummary({ call, acknowledgedAt }: Alert): string {
  if (call) return CALL_LABELS[call.status];
  return acknowledgedAt ? 'No call: acknowledged first.' : 'No call yet.';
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
  const type = ALERT_TYPES[alert.type];
  const dose =
    alert.type === 'missed_dose' ? doses.find((item) => item.id === alert.sourceId) : undefined;

  return (
    <div className="alert-item">
      <p>
        <StatusBadge tone={type.tone}>{type.label}</StatusBadge>
      </p>
      <p id={messageId}>
        <strong>{alert.message}</strong>
      </p>
      <p className="muted">
        {dose && <>Due {formatDateTime(dose.dueAt)}. </>}
        Alert raised {formatDateTime(alert.createdAt)}.
      </p>
      {dose?.correction && <p>{describeCorrection(dose)}</p>}
      <p>
        {callSummary(alert)}
        {alert.call?.detail && <span className="alert-item__detail">{alert.call.detail}</span>}
      </p>
      {alert.acknowledgedAt ? (
        <p className="muted">Acknowledged {formatDateTime(alert.acknowledgedAt)}.</p>
      ) : (
        <p>
          <Button aria-describedby={messageId} onClick={() => acknowledgeAlert(store, alert.id)}>
            Acknowledge
          </Button>
        </p>
      )}
    </div>
  );
}

/** Newest first. */
export function compareByAge(a: Alert, b: Alert): number {
  return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
}
