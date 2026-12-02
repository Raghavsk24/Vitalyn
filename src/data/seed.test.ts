import { describe, expect, it } from 'vitest';
import { atLocalTime, toLocalDateString } from './dates';
import { alertId, doseId } from './ids';
import { createSeedData, SEED_IDS } from './seed';
import { parseAppData } from './validate';

describe.each(['00:00', '09:30', '13:59', '14:00', '23:59'])('seed data at %s', (time) => {
  const now = atLocalTime('2026-03-10', time);
  const data = createSeedData(now);
  const today = toLocalDateString(now);
  const todays = data.doses.filter((dose) => dose.date === today);

  it('survives a round trip through the validator', () => {
    expect(parseAppData(JSON.stringify(data))).toEqual(data);
  });

  it('has a patient and a linked family member with fictional phone numbers', () => {
    const family = data.users.find((user) => user.id === SEED_IDS.family);
    expect(family?.patientId).toBe(SEED_IDS.patient);
    expect(data.users.every((user) => /555-01\d\d$/.test(user.phone ?? ''))).toBe(true);
  });

  it('has a scheduled dose due right now, and nothing overdue beyond it', () => {
    const open = data.doses.filter(
      (dose) => dose.status === 'scheduled' && Date.parse(dose.dueAt) <= now.getTime(),
    );
    expect(open.length).toBeGreaterThan(0);
    expect(open.every((dose) => dose.dueAt === now.toISOString())).toBe(true);
    expect(todays.length).toBe(3);
  });

  it('has doses on each of the next six days', () => {
    expect(new Set(data.doses.map((dose) => dose.date)).size).toBe(13);
  });

  it('uses deterministic ids and consistent references', () => {
    for (const dose of data.doses) {
      expect(dose.id).toBe(doseId(dose.medicationId, dose.date, dose.slot));
    }
    for (const checkIn of data.checkIns) {
      expect(Date.parse(checkIn.createdAt)).toBeLessThanOrEqual(now.getTime());
      for (const id of checkIn.doseIds) {
        expect(data.doses.find((dose) => dose.id === id)?.checkInId).toBe(checkIn.id);
      }
    }
  });

  it('already has an acknowledged alert for every missed dose and red flag', () => {
    const sources = [
      ...data.doses.filter((d) => d.status === 'missed').map((d) => alertId('missed_dose', d.id)),
      ...data.checkIns.filter((c) => c.redFlag).map((c) => alertId('red_flag', c.id)),
    ];
    expect(sources.length).toBeGreaterThan(1);
    expect(data.alerts.map((alert) => alert.id).sort()).toEqual(sources.sort());
    expect(data.alerts.every((alert) => alert.acknowledgedAt)).toBe(true);
  });
});
