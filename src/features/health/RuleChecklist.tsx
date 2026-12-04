import { Check, Minus, X } from 'lucide-react';
import { RECENT_DAYS } from './metrics';
import { Panel, Note } from './Panel';
import { compareAll } from './rules';
import { SAMPLE } from './sample';

/** Every notable-change rule, ticked when the sample data meets it. */
export function RuleChecklist() {
  const comparisons = compareAll(SAMPLE.daily);
  const met = comparisons.filter((comparison) => comparison.result?.met).length;
  return (
    <Panel title={`Rules: ${met} of ${comparisons.length} met`}>
      <ul
        aria-label="Rules"
        className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-3 p-0 sm:grid-cols-2 lg:grid-cols-3"
      >
        {comparisons.map(({ rule, result }) => {
          const [Icon, status, box] = !result
            ? [Minus, 'Not enough readings', 'border-input text-muted-foreground']
            : result.met
              ? [Check, 'Met', 'border-primary bg-primary text-primary-foreground']
              : [X, 'Not met', 'border-input text-muted-foreground'];
          return (
            <li key={rule.metric.key} className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className={`grid size-6 shrink-0 place-items-center rounded-md border ${box}`}
              >
                <Icon className="size-4" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{rule.name}</span>
                <span className="text-xs text-muted-foreground">
                  {status} · changes by {rule.text} or more
                </span>
              </span>
            </li>
          );
        })}
      </ul>
      <Note>Last {RECENT_DAYS} days against the days before. These are not medical limits.</Note>
    </Panel>
  );
}
