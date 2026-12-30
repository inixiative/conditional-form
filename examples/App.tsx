import { useCallback, useMemo, useState } from 'react';
import { createDraft, type FormDraft } from '../src';
import { type UpdateDraft, useConditionalForm } from '../src/react';
import { type Start, starts } from './drafts';
import { Question } from './Question';
import { openForm, submitForm, type Tier } from './server';

const TAMPERED = { levelId: 'regional', categoryId: 'league', 'configuration.rounds': 'seven' };

const Panel = ({ title, value }: { title: string; value: unknown }) => (
  <section>
    <h2>{title}</h2>
    <pre>{JSON.stringify(value, null, 2)}</pre>
  </section>
);

export const App = () => {
  const [tier, setTier] = useState<Tier>('basic');
  const [start, setStart] = useState<Start>('blank');
  const [draft, setDraft] = useState<FormDraft>({});
  const [received, setReceived] = useState<unknown>(null);
  const update = useCallback<UpdateDraft>(
    (patch) => setDraft((previous) => ({ ...previous, ...patch })),
    [],
  );
  const built = useMemo(() => openForm(tier), [tier]);
  const form = useConditionalForm({ form: built, value: draft, update });
  const startFrom = (next: Start) => {
    setStart(next);
    setDraft(createDraft({ form: built, ...starts[next] }));
  };

  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setReceived(submitForm(tier, form.answers));
        }}
      >
        <h1>New event</h1>
        <label>
          Your store is{' '}
          <select id="tier" value={tier} onChange={(event) => setTier(event.target.value as Tier)}>
            <option value="basic">basic</option>
            <option value="premier">premier</option>
          </select>
        </label>{' '}
        <label>
          Start from{' '}
          <select
            id="start"
            value={start}
            onChange={(event) => startFrom(event.target.value as Start)}
          >
            <option value="blank">nothing</option>
            <option value="lastEvent">your last event</option>
            <option value="paused">a form you paused</option>
          </select>
        </label>
        {form.questions.map((question) => (
          <Question key={question.key} question={question} />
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
