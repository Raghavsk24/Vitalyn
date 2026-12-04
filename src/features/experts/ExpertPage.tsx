import { Textarea } from '@/components/ui/textarea';
import { Mic } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { PATIENT_EXPERTS_PATH } from '@/app/paths';
import { Button, Card, Page, StatusBadge } from '@/components';
import { Button as BaseButton } from '@/components/ui/button';
import { useAppData, useCurrentUser } from '@/data';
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
  const family = useAppData().users.filter(
    (item) => item.role === 'family' && item.patientId === user?.id,
  );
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
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 wrap-anywhere">
      <Link className="inline-flex min-h-12 items-center self-start underline" to={PATIENT_EXPERTS_PATH}>
        Back to all experts
      </Link>
      <div className="flex items-center gap-3">
        <ExpertAvatar expert={expert} />
        <Page title={expert.name} description={expert.focus} />
      </div>
      <Card tone="warning" title="Urgent help">
        <p>{expert.urgent}</p>
      </Card>
      <Card title="What is the problem?">
        <p>
          <StatusBadge tone="info">Voice coming soon</StatusBadge>
        </p>
        <BaseButton type="button" variant="outline" disabled>
          <Mic aria-hidden="true" />
          Talk to this expert
        </BaseButton>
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
            Show sample reply
          </Button>
        </form>
      </Card>
      <div aria-live="polite" className="flex flex-col gap-4">
        {reply && <Reply reply={reply} family={family.map((member) => member.name)} />}
      </div>
    </div>
  );
}

function Reply({ reply, family }: { reply: ExpertReply; family: string[] }) {
  return (
    <>
      <Card tone="info" title="Sample reply">
        <p>
          This is fixed example text. No AI has read your problem, and this is not a diagnosis or
          medical advice.
        </p>
        <ul>
          {reply.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
        <p>
          <strong>Who to talk to:</strong> {reply.referral}
        </p>
      </Card>
      <Card title="Dashboard update (preview)">
        <p>{reply.dashboardNote}</p>
        <p>
          <strong>Not saved.</strong> Your dashboard and your family’s are unchanged.
        </p>
      </Card>
      <Card title="Family text (preview)">
        <p>{reply.familyText}</p>
        <p>
          {family.length > 0
            ? `Would go to: ${family.join(', ')}.`
            : 'No family member is linked yet.'}{' '}
          <strong>Not sent.</strong> If you want them to know, contact them yourself.
        </p>
      </Card>
    </>
  );
}
