import { bindRule, type CheckOptions, listBindings } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';
import { mapConditions } from './mapConditions';

export type Bindings = NonNullable<CheckOptions['bindings']>;

/** Fills in each `{ bind }`. Throws on a missing one, even where this person can't get to it. */
export const bindForm = (
  questions: readonly ComposedQuestion[],
  bindings: Bindings,
): ComposedQuestion[] => {
  const bound = questions.map((question) =>
    mapConditions(question, (condition) => bindRule(condition, bindings)),
  );
  const [missing] = bound
    .flatMap(listConditions)
    .flatMap((condition) => listBindings(condition, { required: true }));
  invariant(missing === undefined, `Missing binding for "${missing}"`);
  return bound;
};
