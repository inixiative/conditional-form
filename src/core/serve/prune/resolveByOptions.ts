import { type CheckOptions, type Condition, check, listFields } from '@inixiative/json-rules';
import { attempt, intersection, uniq } from 'es-toolkit';
import { answerOf } from '../../shared/answerOf';
import { isList } from '../../shared/isList';
import type { ComposedQuestion } from '../../shared/types';
import { answersToRecord } from './answersToRecord';

/** Settles a test of a question that comes out the same whichever option is picked, or none. So what
 *  waits for an option this person can't have never holds. */
export const resolveByOptions = (
  test: Condition,
  questions: readonly ComposedQuestion[],
  checkOptions: CheckOptions,
): Condition => {
  const node = test as { field?: unknown; operator?: unknown; value?: unknown };
  const question = questions.find((each) => each.key === node.field);
  if (!question?.options || listFields(test).length > 1) return test;
  const { key, type, options } = question;
  // Of a list, only these ask each pick by itself.
  if (isList(type) && !['contains', 'notContains'].includes(String(node.operator))) return test;
  const answers = options.map(answerOf).map((pick) => (isList(type) ? [pick] : pick));
  // A pick that breaks the test fails it, as it does in the browser.
  const results = [undefined, ...answers].map(
    (answer) =>
      attempt(() => check(test, answersToRecord({ [key]: answer }), checkOptions))[1] === true,
  );
  if (uniq(results).length === 1) return results[0] as boolean;
  if (!['in', 'notIn'].includes(String(node.operator))) return test;
  // An option this person can't have isn't named either.
  return { ...node, value: intersection([node.value].flat(), answers) } as Condition;
};
