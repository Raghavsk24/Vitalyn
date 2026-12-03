import { Button, Page, StatusBadge } from '@/components';
import { formatDate, useAppData, type Dose, type User } from '@/data';
import { DosePanel, type DosePanelProps } from './DosePanel';
import { EmergencyAdvice } from './EmergencyAdvice';
import type { RecordResult } from './records';
import type { DoseGroup } from './schedule';
import { NO_DOUBLE_DOSE, SLOT_NAMES } from './text';
import { useScreenFocus } from './useScreenFocus';

export interface DoseGuideProps {
  group: DoseGroup;
  now: Date;
  contacts: readonly User[];
  emergency: boolean;
  onRecorded: (result: RecordResult) => void;
  onExit: () => void;
}

/**
 * The medicine after the check-in. It keeps showing the same compartment, even
 * if its time passes or its records change while the screen is open.
 */
export function DoseGuide({ group, now, contacts, emergency, onRecorded, onExit }: DoseGuideProps) {
  const { doses } = useAppData();
  const inGroup = doses.filter((dose) => group.doseIds.includes(dose.id));
  const waiting = inGroup.filter((dose) => dose.status === 'scheduled');

  return (
    <Page
      title="Your medicine"
      description={`${SLOT_NAMES[group.slot]}, ${formatDate(group.date)}`}
    >
      {emergency && <EmergencyAdvice contacts={contacts} />}
      {waiting.length > 0 ? (
        <>
          <FocusedPanel group={group} now={now} waiting={waiting} onRecorded={onRecorded} />
          <Button variant="secondary" block onClick={onExit}>
            Back to today
          </Button>
        </>
      ) : (
        <NothingToRecord doses={inGroup} onExit={onExit} />
      )}
    </Page>
  );
}

/** The panel with focus moved to its heading on arrival. */
function FocusedPanel(props: DosePanelProps) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  return <DosePanel {...props} headingRef={heading} />;
}

/** Reached when the doses were recorded, missed or removed in the meantime. */
function NothingToRecord({ doses, onExit }: { doses: Dose[]; onExit: () => void }) {
  const heading = useScreenFocus<HTMLHeadingElement>();
  return (
    <>
      <h2 ref={heading} tabIndex={-1} className="mb-0">
        Nothing to record here
      </h2>
      {doses.length === 0 ? (
        <p>The medicine schedule has changed. Check today's list.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {doses.map((dose) => (
            <li key={dose.id} className="flex flex-col items-start gap-1 px-3 py-2">
              <strong>{dose.medicationName}</strong>
              <StatusBadge status={dose.status} />
            </li>
          ))}
        </ul>
      )}
      {doses.some((dose) => dose.status === 'taken') && (
        <p>
          <strong>Do not take a medicine marked "Taken" again.</strong>
        </p>
      )}
      {doses.some((dose) => dose.status === 'missed') && (
        <p>
          <strong>{NO_DOUBLE_DOSE}</strong> If you already took it, record that on today's list.
        </p>
      )}
      <Button block onClick={onExit}>
        Back to today
      </Button>
    </>
  );
}
