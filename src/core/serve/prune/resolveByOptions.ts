import { type CheckOptions, type Condition, listFields } from '@inixiative/json-rules';
import { intersection, uniq } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import { answerOf } from '../../shared/answerOf';
import { holdsFor } from '../../shared/holdsFor';
import { isList } from '../../shared/isList';
import type { ComposedQuestion } from '../../shared/types';

/** Settles a test of a question that comes out the same whichever option is the answer, or none. So
 *  what waits for an option this person can't have never holds. */
export const resolveByOptions = (
  test: Condition,
  questions: readonly ComposedQuestion[],
  checkOptions: CheckOptions,
): Condition => {
  const node = test as { field?: unknown; operator?: unknown; value?: unknown };
  const question = questions.find((each) => each.key === node.field);
  if (!question?.options || listFields(test).length > 1) return test;
  const { key, type, options } = question;
  // Of a list, only these ask each answer by itself.
  if (isList(type) && !['contains', 'notContains'].includes(String(node.operator))) return test;
  const answers = options.map(answerOf).map((answer) => (isList(type) ? [answer] : answer));
  const results = [undefined, ...answers].map((answer) =>
    holdsFor(test, set({}, key.split('.'), answer), checkOptions),
  );
  if (uniq(results).length === 1) return results[0] as boolean;
  if (!['in', 'notIn'].includes(String(node.operator)) || !Array.isArray(node.value)) return test;
  // An option this person can't have isn't named either.
  return { ...node, value: intersection(node.value, answers) } as Condition;
};
