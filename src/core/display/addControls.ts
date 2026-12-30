import type { OptionValue } from '../shared/types';
import { isListType } from '../shared/typeTraits';
import type { EditableQuestion, UpdateDraft } from './controlTypes';
import { listWithheldPicks } from './listWithheldPicks';
import type { DisplayedQuestion, FormDraft } from './types';

type AddControlsOptions = { question: DisplayedQuestion; draft: FormDraft; update: UpdateDraft };

/** Adds `entered`, `set`, `clear` and, for a list, `toggle` to a question. */
export const addControls = ({ question, draft, update }: AddControlsOptions): EditableQuestion => {
  const { key, type, options } = question;
  const entered = draft[key];
  const commit = type === 'Boolean' || options !== undefined;
  const write = (value: FormDraft[string]) => update({ [key]: value }, { commit });
  const clear = () => update({ [key]: null }, { commit: true });
  if (!isListType(type)) return { ...question, entered, set: write, clear } as EditableQuestion;

  const withheld = listWithheldPicks(question, entered);
  const picked = (question.value ?? []) as readonly OptionValue[];
  const set = (values: readonly OptionValue[]) =>
    write([...withheld, ...values] as FormDraft[string]);
  const toggle = (value: OptionValue) =>
    set(picked.includes(value) ? picked.filter((each) => each !== value) : [...picked, value]);
  return { ...question, entered, set, clear, toggle } as EditableQuestion;
};
