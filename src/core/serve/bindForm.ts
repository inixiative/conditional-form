import { bindRule, type CheckOptions, type Condition, listBindings } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';

export type Bindings = NonNullable<CheckOptions['bindings']>;

/** Fills in each `{ bind }`. Throws on a missing one, even where this person can't get to it. */
export const bindForm = (
  questions: readonly ComposedQuestion[],
  bindings: Bindings,
): ComposedQuestion[] => {
  const bind = (condition: Condition): Condition => bindRule(condition, bindings);
  const bound = questions.map((question) => ({
    ...question,
    conditions: bind(question.conditions),
    required: bind(question.required),
    reask: bind(question.reask),
    options: question.options?.map((option) => ({
      ...option,
      conditions: bind(option.conditions),
    })),
  }));
  const [missing] = bound
    .flatMap(listConditions)
    .flatMap((condition) => listBindings(condition, { required: true }));
  invariant(missing === undefined, `Missing binding for "${missing}"`);
  return bound;
};
