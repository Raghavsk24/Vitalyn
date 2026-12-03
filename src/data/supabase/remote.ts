import type { SupabaseClient } from '@supabase/supabase-js';
import { addDays, toLocalDateString } from '../dates';
import type { Change } from './changes';
import { toAppData, type Row } from './rows';
import type { Remote } from './store';

/** How much dose history is loaded. */
const HISTORY_DAYS = 14;
const RECENT_RECORDS = 200;
/**
 * Deletions, including a removed family link, are not sent as live
 * notifications, so this is how long another device can take to show one. It
 * also covers lost notifications.
 */
export const POLL_MS = 60_000;

async function rows(query: PromiseLike<{ data: unknown; error: unknown }>): Promise<Row[]> {
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Row[];
}

/**
 * The data of the signed-in patient, or of the patient linked to the signed-in
 * family member.
 */
export function createSupabaseRemote(client: SupabaseClient, userId: string): Remote {
  let patientId = '';
  let zoneReported = false;

  /** The server schedules doses on the patient's clock, so their device says which. */
  async function reportTimeZone() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const { error } = await client.rpc('set_time_zone', { p_zone: zone });
    // The website works without it; the next load tries again.
    if (error) console.warn('Could not report the time zone.', error);
    else zoneReported = true;
  }

  async function load() {
    const [profiles, links] = await Promise.all([
      rows(client.from('profiles').select()),
      rows(client.from('care_links').select()),
    ]);
    const me = profiles.find((profile) => profile.id === userId);
    if (!me) throw new Error('This account has no Vitalyn profile.');
    const id =
      me.role === 'patient'
        ? userId
        : (links.find((link) => link.family_id === userId)?.patient_id as string | undefined);
    patientId = id ?? '';
    // A family member who is not linked, or no longer: their account and nothing else.
    if (!id) {
      return toAppData({
        profiles: [me],
        care_links: [],
        medications: [],
        doses: [],
        check_ins: [],
        alerts: [],
        settings: [],
      });
    }
    if (me.role === 'patient' && !zoneReported) await reportTimeZone();

    const of = (table: string) => client.from(table).select().eq('patient_id', id);
    const since = addDays(toLocalDateString(new Date()), -HISTORY_DAYS);
    const [medications, doses, checkIns, alerts, settings] = await Promise.all([
      rows(of('medications').order('created_at')),
      rows(of('doses').gte('date', since).order('due_at')),
      rows(of('check_ins').order('created_at', { ascending: false }).limit(RECENT_RECORDS)),
      rows(of('alerts').order('created_at', { ascending: false }).limit(RECENT_RECORDS)),
      rows(of('settings')),
    ]);
    return toAppData({
      profiles,
      care_links: links,
      medications,
      doses,
      check_ins: checkIns.reverse(),
      alerts: alerts.reverse(),
      settings,
    });
  }

  async function apply(change: Change) {
    if (!patientId) throw new Error('This account is not linked to a patient.');
    const table = client.from(change.table);
    if (change.op === 'insert') {
      // Ids are deterministic: a row another device already created is left alone.
      await rows(table.upsert({ ...change.row, patient_id: patientId }, { ignoreDuplicates: true }));
    } else if (change.op === 'upsert') {
      await rows(table.upsert({ ...change.row, patient_id: patientId }));
    } else if (change.op === 'delete') {
      await rows(table.delete().eq('patient_id', patientId).eq('id', change.id));
    } else {
      const updated = await rows(
        table.update(change.row).eq('patient_id', patientId).eq('id', change.id).select('id'),
      );
      // Row-level security hides a refused update as "no rows".
      if (updated.length === 0) throw new Error(`The ${change.table} change was not allowed.`);
    }
  }

  function watch(onChange: () => void) {
    const channel = client
      .channel('vitalyn-data')
      // Inserts and updates: the database publishes nothing else.
      .on('postgres_changes', { event: '*', schema: 'public' }, onChange)
      // Changes made while disconnected are not replayed, so look again.
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') onChange();
      });
    const timer = window.setInterval(onChange, POLL_MS);
    document.addEventListener('visibilitychange', onChange);
    window.addEventListener('online', onChange);
    return () => {
      void client.removeChannel(channel);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onChange);
      window.removeEventListener('online', onChange);
    };
  }

  return { load, apply, watch };
}
