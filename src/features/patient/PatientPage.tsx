import { useState } from 'react';
import { useAppData, useCurrentUser, useNow, usePatient } from '@/data';
import { CheckInQuestions } from './CheckInQuestions';
import { Confirmation } from './Confirmation';
import { DoseGuide } from './DoseGuide';
import { hasRedFlagOn, type RecordResult } from './records';
import { todaySchedule, type DoseGroup } from './schedule';
import { Today } from './Today';
import { WriteNote } from './WriteNote';

type Screen =
  | { name: 'today'; notice?: string }
  | { name: 'questions'; group: DoseGroup; afterDose?: boolean }
  | { name: 'guide'; group: DoseGroup }
  | { name: 'saved'; group: DoseGroup; result: RecordResult }
  | { name: 'note' };

/** Patient: the companion screen on the organizer's phone. Shown at `/patient`. */
export function PatientPage() {
  const { users, doses, checkIns, settings } = useAppData();
  const user = useCurrentUser();
  const patient = usePatient();
  const now = useNow(15_000);
  const [screen, setScreen] = useState<Screen>({ name: 'today' });
  /** True after coming back from another screen, not on first load. */
  const [returned, setReturned] = useState(false);
  /** Set on a worrying answer, so the advice shows even if saving it failed. */
  const [reported, setReported] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');

  const schedule = todaySchedule(doses, now, settings.graceMinutes);
  const family = users.filter(
    (candidate) => candidate.role === 'family' && candidate.patientId === patient?.id,
  );
  const contacts = family.filter((member) => member.phone);
  const emergency = reported || hasRedFlagOn(checkIns, schedule.date);
  const help = { contacts, emergency };

  const showToday = (notice?: string) => {
    setReturned(true);
    setScreen({ name: 'today', notice });
  };
  const showSaved = (group: DoseGroup, result: RecordResult) => {
    // When nothing changed, the screen already shows what happened.
    if (result.doseIds.length > 0) setScreen({ name: 'saved', group, result });
  };

  return (
    <div className="mx-auto w-full max-w-lg wrap-anywhere">
      {screen.name === 'today' && (
        <Today
          {...help}
          user={user}
          focusOnArrival={returned}
          notice={screen.notice}
          schedule={schedule}
          now={now}
          graceMinutes={settings.graceMinutes}
          onRecorded={showSaved}
          onCheckIn={(group) => setScreen({ name: 'questions', group })}
          onWriteNote={() => setScreen({ name: 'note' })}
        />
      )}
      {screen.name === 'questions' && (
        <CheckInQuestions
          {...help}
          group={screen.group}
          afterDose={screen.afterDose}
          onEmergency={() => setReported(true)}
          onShowMedicine={() => setScreen({ name: 'guide', group: screen.group })}
          onExit={(saved) => showToday(saved ? 'Your check-in is saved.' : undefined)}
        />
      )}
      {screen.name === 'guide' && (
        <DoseGuide
          {...help}
          group={screen.group}
          now={now}
          onRecorded={(result) => showSaved(screen.group, result)}
          onExit={() => showToday()}
        />
      )}
      {screen.name === 'saved' && (
        <Confirmation
          {...help}
          group={screen.group}
          result={screen.result}
          onCheckIn={() =>
            setScreen({
              name: 'questions',
              group: { ...screen.group, doseIds: screen.result.doseIds },
              afterDose: true,
            })
          }
          onDone={() => showToday()}
        />
      )}
      {screen.name === 'note' && (
        <WriteNote
          {...help}
          draft={noteDraft}
          onDraftChange={setNoteDraft}
          hasFamily={family.length > 0}
          onExit={() => showToday()}
        />
      )}
    </div>
  );
}
