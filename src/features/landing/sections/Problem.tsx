import { Section } from './Section';

const FIGURES = [
  {
    figure: '63M',
    label: 'Americans are family caregivers',
    facts: ['Nearly 1 in 4 caregivers feel isolated.', '6 in 10 also hold a job.'],
  },
  {
    figure: '26%',
    label: 'of adults 65 and older live alone',
    facts: ['31% of women and 19% of men.', '1 in 5 of those who live alone are in poverty.'],
  },
  {
    figure: '11%+',
    label: 'of older adults’ hospital stays are tied to missed pills',
    facts: [
      '9 in 10 adults 65 and older take a prescription.',
      'About 30% of their admissions are drug-related.',
    ],
  },
];

export function Problem() {
  return (
    <Section
      id="problem"
      title="Problem"
      lead="Many families have to look after a parent’s health from a long distance, without seeing how each day goes."
      tinted
    >
      <ul className="grid gap-4 md:grid-cols-3">
        {FIGURES.map(({ figure, label, facts }) => (
          <li key={figure} className="flex flex-col items-center gap-4 rounded-xl border bg-card p-6">
            <p className="flex flex-col items-center gap-3 text-center">
              <span className="flex size-32 items-center justify-center rounded-full bg-green text-4xl font-bold text-navy">
                {figure}
              </span>{' '}
              <span className="max-w-[18rem] font-semibold text-balance md:min-h-[3.25rem]">
                {label}
              </span>
            </p>
            <ul className="flex w-full list-disc flex-col gap-1 border-t pt-4 pl-5 text-muted-foreground">
              {facts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Section>
  );
}
