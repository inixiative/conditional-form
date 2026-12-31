import type { BuiltForm } from '../shared/types';
import { type Bindings, bindForm } from './bindForm';
import { composeForm } from './compose/composeForm';
import { composeFreeForm } from './compose/composeFreeForm';
import type { Question } from './compose/types';
import { type PruneFormOptions, pruneForm } from './prune/pruneForm';
import { validateForm } from './validate/validateForm';

type FormSource =
  /** `form` is one you store, and `questions` are ones you already have. */
  { form: object; questions?: undefined } | { form?: undefined; questions: readonly Question[] };

export type BuildFormOptions = FormSource &
  PruneFormOptions & {
    /** The values of `{ bind }` in conditions. */
    bindings?: Bindings;
  };

/** Builds one person's form, for `displayForm`. */
export const buildForm = ({
  form,
  questions,
  bindings = {},
  ...person
}: BuildFormOptions): BuiltForm => {
  const composed = form ? composeForm(form) : composeFreeForm(questions);
  const bound = bindForm(composed, bindings);
  validateForm(bound);
  return pruneForm(bound, person);
};
