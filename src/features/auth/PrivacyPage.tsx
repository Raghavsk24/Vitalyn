import type { ReactNode } from 'react';
import { Page } from '@/components';
import { DeleteAccount } from './DeleteAccount';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="m-0">{title}</h2>
      {children}
    </section>
  );
}

const LIST = 'm-0 flex list-disc flex-col gap-1 pl-5';

/** Shown at `/privacy`, to everyone. Needs no data. */
export function PrivacyPage() {
  return (
    <Page title="Privacy" description="What Vitalyn stores and who can see it.">
      <div className="flex max-w-2xl flex-col gap-5">
        <p className="m-0">
          Vitalyn is an early product, not a medical device. It is not HIPAA compliant, holds no
          security certification and does not use end-to-end encryption. Only enter what you are
          comfortable storing in such a product.
        </p>

        <Section title="What is stored">
          <ul className={LIST}>
            <li>
              <strong>Your account:</strong> name, email address, whether you are a patient or a
              family member, and when you accepted the product limits. A family member may add a
              phone number, stored with their consent to alert calls and shown to their patient. The sign-in service keeps a
              scrambled form (a hash) of your password, not the password itself.
            </li>
            <li>
              <strong>Medicines:</strong> names, instructions, days and times, and for each dose
              whether it was marked taken, skipped or missed, including later corrections.
            </li>
            <li>
              <strong>Check-ins:</strong> how the patient said they felt, whether they ate, whether
              they reported a fall, dizziness or chest pain, and anything they wrote.
            </li>
            <li>
              <strong>Alerts and settings:</strong> alerts about missed doses and worrying answers
              and when each was acknowledged, schedule settings and the patient's time zone.
            </li>
            <li>
              <strong>Family links:</strong> which family accounts follow which patient. Invite
              codes are stored only as a hash and stop working after 30 minutes. The times of wrong
              codes are kept to limit guessing.
            </li>
          </ul>
        </Section>

        <Section title="Who can see it">
          <ul className={LIST}>
            <li>
              <strong>The patient</strong> sees their own records, and the name and email address of
              each linked family member.
            </li>
            <li>
              <strong>A linked family member</strong> sees the patient's name, medicines, doses,
              check-ins (including what was written), alerts and settings. They can add and change
              medicines and upcoming doses, acknowledge alerts and change how long a dose may wait
              before it counts as missed. They cannot mark a dose taken or write a check-in.
            </li>
            <li>
              <strong>Other users and visitors</strong> cannot see it. The database enforces this.
            </li>
            <li>
              <strong>The people who run this website</strong> have administrator access to the
              database and can technically read everything in it.
            </li>
            <li>
              <strong>Service providers:</strong> accounts and records are kept by Supabase, and the
              website is served by Vercel. Like any web host, they process technical details such as
              your IP address.
            </li>
          </ul>
        </Section>

        <Section title="In your browser">
          <p className="m-0">
            Your browser keeps a sign-in token so that you stay signed in. Sign out on a shared
            device.
          </p>
        </Section>

        <Section title="What Vitalyn does not collect">
          <ul className={LIST}>
            <li>Nothing from the pill organizer: it has no sensors or electronics.</li>
            <li>No audio. The voice agent does not work yet and the microphone is not used.</li>
            <li>
              Nothing from a watch or other wearable. Any health readings shown are invented sample
              data.
            </li>
            <li>This website adds no advertising or analytics trackers.</li>
          </ul>
        </Section>

        <Section title="Removing access and deleting">
          <p className="m-0">
            A patient can remove a family member under "My family". The database refuses that person
            from then on, and a page they already have open updates within about a minute. It cannot
            take back what they have already seen or copied. Removing a medicine keeps the history
            of its past doses.
          </p>
          <p className="m-0">
            You can delete your own account here while signed in. Deleting a patient account removes
            that patient's medicines, doses, check-ins, alerts, settings and family links, and cuts
            linked family off. Deleting a family account removes its links, phone number and call
            consent, and leaves the patient's records. Copies in the database provider's backups
            last until those expire.
          </p>
          <DeleteAccount />
        </Section>
      </div>
    </Page>
  );
}
