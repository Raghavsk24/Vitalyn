import { useState } from 'react';
import { useAppData, useNow, usePatient, useStore } from '@/data';
import { CheckInQuestions } from './CheckInQuestions';
import { Confirmation } from './Confirmation';
import { DispenserSetup, type SetupStep } from './DispenserSetup';
import { DoseGuide } from './DoseGuide';
import { hasRedFlagOn, recordSkippedCheckIn, type RecordResult } from './records';
import { todaySchedule, type DoseGroup } from './schedule';
import { Today } from './Today';

type Screen =
  | { name: 'today' }
  | { name: 'questions'; group: DoseGroup }
  | { name: 'guide'; group: DoseGroup }
  | { name: 'saved'; group: DoseGroup; result: RecordResult }
  | { name: 'setup'; step: SetupStep };

/** Patient: the companion screen on the organizer's phone. Shown at `/patient`. */
export function PatientPage() {
  const store = useStore();
  const { users, doses, checkIns, settings } = useAppData();
  const patient = usePatient();
  const now = useNow(15_000);
  const [screen, setScreen] = useState<Screen>({ name: 'today' });
  /** True after coming back from another screen, not on first load. */
  const [returned, setReturned] = useState(false);
  /** Set on a worrying answer, so the advice shows even if saving it failed. */
  const [reported, setReported] = useState(false);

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
      className={`mx-auto w-full wrap-anywhere ${screen.name === 'today' || screen.name === 'setup' ? 'max-w-6xl' : 'max-w-lg'}`}
    >
      {screen.name === 'today' && (
        <Today
          {...help}
          focusOnArrival={returned}
          schedule={schedule}
          now={now}
          graceMinutes={settings.graceMinutes}
          onCheckIn={(group) => setScreen({ name: 'questions', group })}
          onSkipCheckIn={skipCheckIn}
          onShowMedicine={showMedicine}
          onSetUp={(step) => setScreen({ name: 'setup', step })}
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
      {screen.name === 'setup' && <DispenserSetup start={screen.step} onExit={showToday} />}
    </div>
  );
}
