import { listBindings } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { listDecidingConditions } from './listDecidingConditions';

/** Throws on a bind nobody supplied, in a part this person can't have too: the browser has no
 *  bindings, and a form should not break for one person alone. */
export const validateBindings = (
  questions: readonly ComposedQuestion[],
  bindings: Readonly<Record<string, unknown>> = {},
): void => {
  for (const question of questions)
    for (const condition of [...listDecidingConditions(question), question.required])
      for (const name of listBindings(condition, { required: true }))
        invariant(Object.hasOwn(bindings, name), `${question.key} needs the binding ${name}`);
};
