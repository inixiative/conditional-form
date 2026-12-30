import { readOwnPath } from '@inixiative/json-rules';
import type { BuiltForm } from '../shared/types';
import { toEntry } from './toEntry';
import type { FormDraft } from './types';

export type CreateDraftOptions = {
  form: BuiltForm;
  /** What is already known, each value where its question's key says: the record being edited, or
   *  answers from somewhere else. */
  record?: Readonly<Record<string, unknown>>;
  /** The draft of a form that was started before. It wins, an answer it cleared included. */
  saved?: FormDraft;
};

/** The draft to open a form with. An answer that no longer fits is handled like any other entry: a
 *  pick that isn't offered counts as unanswered. */
export const createDraft = ({ form, record = {}, saved = {} }: CreateDraftOptions): FormDraft => {
  const known: FormDraft = {};
  for (const { key, type } of form.questions) {
    const stored = readOwnPath(record, key);
    const entry = stored === undefined || stored === null ? undefined : toEntry(type, stored);
    if (entry !== undefined) known[key] = entry as FormDraft[string];
  }
  return { ...known, ...saved };
};
