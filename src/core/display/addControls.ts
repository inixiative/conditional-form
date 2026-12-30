import type { EditableQuestion, UpdateDraft } from './controlTypes';
import { listWithheldPicks } from './listWithheldPicks';
import type { DisplayedQuestion, FormDraft } from './types';

const TYPED_KINDS = new Set<DisplayedQuestion['kind']>(['text', 'number', 'date']);

type AddControlsOptions = { question: DisplayedQuestion; draft: FormDraft; update: UpdateDraft };

/** Adds `set`, `clear` and, for a `multiChoice`, `toggle` to a question. */
export const addControls = ({ question, draft, update }: AddControlsOptions): EditableQuestion => {
  const { questionId, kind } = question;
  const write = (value: FormDraft[string]) =>
    update({ [questionId]: value }, { commit: !TYPED_KINDS.has(kind) });
  const clear = () => update({ [questionId]: null }, { commit: true });
  if (question.kind !== 'multiChoice')
    return { ...question, set: write, clear } as EditableQuestion;

  const withheld = listWithheldPicks(question, draft[questionId]);
  const picked = question.value ?? [];
  const set = (value: readonly string[]) => write([...withheld, ...value]);
  const toggle = (optionId: string) =>
    set(picked.includes(optionId) ? picked.filter((id) => id !== optionId) : [...picked, optionId]);
  return { ...question, set, clear, toggle };
};
