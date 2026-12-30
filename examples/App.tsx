import { useCallback, useMemo, useState } from 'react';
import type { FormDraft } from '../src';
import { type UpdateDraft, useConditionalForm } from '../src/react';
import { Question } from './Question';
import { openForm, submitForm, type Tier } from './server';

const TAMPERED = { country: 'FR', delivery: 'courier', neighborName: 'Injected' };

const Panel = ({ title, value }: { title: string; value: unknown }) => (
  <section>
    <h2>{title}</h2>
    <pre>{JSON.stringify(value, null, 2)}</pre>
  </section>
);

export const App = () => {
  const [tier, setTier] = useState<Tier>('free');
  const [draft, setDraft] = useState<FormDraft>({});
  const [received, setReceived] = useState<unknown>(null);
  const update = useCallback<UpdateDraft>(
    (patch) => setDraft((previous) => ({ ...previous, ...patch })),
    [],
  );
  const built = useMemo(() => openForm(tier), [tier]);
  const form = useConditionalForm({ form: built, value: draft, update });

  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setReceived(submitForm(tier, form.answers));
        }}
      >
        <h1>Shipping</h1>
        <label>
          Your organization is{' '}
          <select value={tier} onChange={(event) => setTier(event.target.value as Tier)}>
            <option value="free">free</option>
            <option value="pro">pro</option>
          </select>
        </label>
        {form.questions.map((question) => (
          <Question key={question.questionId} question={question} />
        ))}
        <button type="submit" disabled={!form.valid}>
          Send
        </button>
        <button type="button" onClick={() => setReceived(submitForm(tier, TAMPERED))}>
          Send a tampered form
        </button>
      </form>
      <Panel title="Draft (never cleared)" value={draft} />
      <Panel title="Answers to send" value={form.answers} />
      <Panel title="What the server kept" value={received} />
    </main>
  );
};
