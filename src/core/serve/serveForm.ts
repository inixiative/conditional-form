import { composeForm } from '../compose/composeForm';
import { composeFreeForm } from '../compose/composeFreeForm';
import type { Question } from '../compose/types';
import type { ServedForm } from '../shared/types';
import { validateForm } from '../validate/validateForm';
import { type Bindings, bindForm } from './bindForm';
import { type PruneFormOptions, pruneForm } from './prune/pruneForm';
import { validateContext } from './validateContext';

type FormSource =
  /** `form` is one you store, and `questions` are ones you already have. */
  { form: object; questions?: undefined } | { form?: undefined; questions: readonly Question[] };

export type ServeFormOptions = FormSource &
  PruneFormOptions & {
    /** The values of `{ bind }` in conditions. */
    bindings?: Bindings;
  };

/** Makes one person's form, for `displayForm`. */
export const serveForm = ({
  form,
  questions,
  bindings = {},
  ...person
}: ServeFormOptions): ServedForm => {
  const composed = form ? composeForm(form) : composeFreeForm(questions);
  const bound = bindForm(composed, bindings);
  validateForm(bound);
  validateContext(bound, person.context);
  return pruneForm(bound, person);
};
