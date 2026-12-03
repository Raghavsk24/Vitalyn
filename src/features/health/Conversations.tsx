import { Callout, DISCLOSURE, Grid, Note, Panel } from './Panel';
import { clockLabel, newestFirst, relativeDay, SAMPLE, type Conversation } from './sample';

interface Dated {
  text: string;
  when: string;
}

function DatedList({ items, none }: { items: Dated[]; none: string }) {
  if (items.length === 0) return <p className="m-0">{none}</p>;
  return (
    <ul className="m-0 flex list-none flex-col divide-y p-0">
      {items.map((item) => (
        <li key={`${item.when}-${item.text}`} className="py-1.5 first:pt-0 last:pb-0">
          {item.text} <span className="block text-sm text-muted-foreground">{item.when}</span>
        </li>
      ))}
    </ul>
  );
}

function Insights({ insights }: { insights: Conversation['insights'] }) {
  const rows = [
    ['Mood', `${insights.mood.label} (${insights.mood.score} of 5)`],
    ['Sleep', insights.sleep],
    ['Appetite', insights.appetite],
    ['Pain', insights.pain],
    ['Concerns', insights.concerns.join('; ') || 'None noted'],
    ['Follow-ups', insights.followUps.join(' ') || 'None noted'],
  ];
  return (
    <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
      {rows.map(([term, text]) => (
        <div key={term} className="contents">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="m-0 break-words">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Conversations({ now }: { now: Date }) {
  const all = newestFirst(SAMPLE.conversations);
  const when = (item: Conversation) => relativeDay(item.daysAgo, now);
  const gather = (key: 'concerns' | 'followUps') =>
    all.flatMap((item) => item.insights[key].map((text) => ({ text, when: when(item) })));
  return (
    <div className="flex flex-col gap-3">
      <Callout>
        <strong>Preview of a voice agent that does not exist yet.</strong> These conversations and
        the notes drawn from them are invented. When it is built, it will record what the patient
        says; it will not diagnose.
      </Callout>
      <Grid>
        <Panel title="Concerns mentioned">
          <DatedList items={gather('concerns')} none="No concerns noted." />
        </Panel>
        <Panel title="Suggested follow-ups">
          <DatedList items={gather('followUps')} none="No follow-ups noted." />
        </Panel>
      </Grid>
      <Note>Mood is a 1 to 5 label given to invented words, not a measurement or an assessment.</Note>
      <Grid>
        {all.map((item) => (
          <Panel key={item.daysAgo} title={`${when(item)} at ${clockLabel(item.time, now)}`}>
            <Insights insights={item.insights} />
            <details>
              <summary className={DISCLOSURE}>Transcript</summary>
              <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
                {item.turns.map((turn, index) => (
                  <li
                    key={index}
                    className={
                      turn.speaker === 'agent'
                        ? 'mr-6 rounded-md bg-muted p-2'
                        : 'ml-6 rounded-md border p-2'
                    }
                  >
                    <strong className="block text-sm">
                      {turn.speaker === 'agent' ? 'Voice agent' : 'Patient'}
                    </strong>
                    {turn.text}
                  </li>
                ))}
              </ol>
            </details>
          </Panel>
        ))}
      </Grid>
    </div>
  );
}
