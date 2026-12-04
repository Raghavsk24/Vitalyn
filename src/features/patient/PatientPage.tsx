import { useState } from 'react';
import { useAppData, useCurrentUser, useNow, usePatient, useStore } from '@/data';
import { CheckInQuestions } from './CheckInQuestions';
import { Confirmation } from './Confirmation';
import { DoseGuide } from './DoseGuide';
import { hasRedFlagOn, recordSkippedCheckIn, type RecordResult } from './records';
import { todaySchedule, type DoseGroup } from './schedule';
import { Today } from './Today';
import { WriteNote } from './WriteNote';

type Screen =
  | { name: 'today' }
  | { name: 'questions'; group: DoseGroup }
  | { name: 'guide'; group: DoseGroup }
  | { name: 'saved'; group: DoseGroup; result: RecordResult }
  | { name: 'note' };

/** Patient: the companion screen on the organizer's phone. Shown at `/patient`. */
export function PatientPage() {
  const store = useStore();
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

  const showToday = () => {
    setReturned(true);
    setScreen({ name: 'today' });
  };
  const showMedicine = (group: DoseGroup) => setScreen({ name: 'guide', group });
  const skipCheckIn = (group: DoseGroup) => {
    try {
      recordSkippedCheckIn(store, group.doseIds);
    } catch (error) {
      // The medicine is shown whether or not the skip could be noted.
      console.error('The skipped check-in could not be saved.', error);
    }
    showMedicine(group);
  };

  return (
    <div
      className={`mx-auto w-full wrap-anywhere ${screen.name === 'today' ? 'max-w-2xl' : 'max-w-lg'}`}
    >
      {screen.name === 'today' && (
        <Today
          {...help}
          user={user}
          focusOnArrival={returned}
          schedule={schedule}
          now={now}
          graceMinutes={settings.graceMinutes}
          onCheckIn={(group) => setScreen({ name: 'questions', group })}
          onSkipCheckIn={skipCheckIn}
          onShowMedicine={showMedicine}
          onWriteNote={() => setScreen({ name: 'note' })}
        />
      )}
      {screen.name === 'questions' && (
        <CheckInQuestions
          {...help}
          group={screen.group}
          onEmergency={() => setReported(true)}
          onShowMedicine={() => showMedicine(screen.group)}
          onExit={showToday}
        />
      )}
      {screen.name === 'guide' && (
        <DoseGuide
          {...help}
          group={screen.group}
          now={now}
          onRecorded={(result) => {
            // When nothing changed, the guide itself explains what happened.
            if (result.doseIds.length > 0) {
              setScreen({ name: 'saved', group: screen.group, result });
            }
          }}
          onExit={showToday}
        />
      )}
      {screen.name === 'saved' && (
        <Confirmation
          {...help}
          group={screen.group}
          result={screen.result}
          onDone={showToday}
        />
      )}
      {screen.name === 'note' && (
        <WriteNote
          {...help}
          draft={noteDraft}
          onDraftChange={setNoteDraft}
          hasFamily={family.length > 0}
          onExit={showToday}
        />
      )}
    </div>
  );
}
