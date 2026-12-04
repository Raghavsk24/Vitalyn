import { Textarea } from '@/components/ui/textarea';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Button, Card, Page } from '@/components';
import { useCurrentUser } from '@/data';
import { ExpertAvatar } from './ExpertAvatar';
import { askExpert, EXPERTS, type Expert, type ExpertReply } from './experts';

/** Patient: talking to one expert. Shown at `/patient/experts/:expertId`. */
export function ExpertPage() {
  const { expertId } = useParams();
  const expert = EXPERTS.find((item) => item.id === expertId);
  if (!expert) return <Navigate to={PATIENT_EXPERTS_PATH} replace />;
  // Keyed, so nothing typed for one expert carries over to another.
  return <Conversation key={expert.id} expert={expert} />;
}

function Conversation({ expert }: { expert: Expert }) {
  const user = useCurrentUser();
  const [problem, setProblem] = useState('');
  const [reply, setReply] = useState<ExpertReply | null>(null);
  const ask = (text: string) => {
    setProblem(text);
    setReply(askExpert(expert, text, user?.name ?? 'The patient'));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (problem.trim()) ask(problem.trim());
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 wrap-anywhere">
      <Link className="inline-flex min-h-12 items-center self-start underline" to={PATIENT_EXPERTS_PATH}>
        Back to all experts
      </Link>
      <div className="flex items-center gap-3">
        <ExpertAvatar expert={expert} />
        <Page title={expert.name} description={expert.focus} />
      </div>
      <Card title="What is the problem?">
        <div className="my-3 flex flex-wrap gap-2">
          {expert.problems.map((text) => (
            <Button key={text} variant="secondary" onClick={() => ask(text)}>
              {text}
            </Button>
          ))}
        </div>
        <form onSubmit={submit} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 font-semibold">
            Or type it
            <Textarea
              className="font-normal"
              rows={3}
              maxLength={500}
              value={problem}
              onChange={(event) => {
                setProblem(event.target.value);
                setReply(null);
              }}
            />
          </label>
          <Button type="submit" disabled={!problem.trim()}>
            Get advice
          </Button>
        </form>
      </Card>
      <div aria-live="polite" className="flex flex-col gap-6">
        {reply && <Reply reply={reply} />}
      </div>
      <p className="m-0 text-muted-foreground">{expert.urgent}</p>
    </div>
  );
}

function Reply({ reply }: { reply: ExpertReply }) {
  return (
    <Card tone="info" title="What to do">
      <ul>
        {reply.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      <p>
        <strong>Who to talk to:</strong> {reply.referral}
      </p>
    </Card>
  );
}
