import type { Condition } from '@inixiative/json-rules';
import type { OptionValue } from '../../shared/types';
import type { HoldsForAnswer } from './resolveByModel';

/** Turns a test of the row of the one answer into a test of the answer. Without an answer there is no
 *  row, and a test that holds then becomes a `notIn`. */
export const resolveByRow = (
  test: Condition,
  key: string,
  answers: readonly OptionValue[],
  holdsForAnswer: HoldsForAnswer,
): Condition => {
  const holdsForNone = holdsForAnswer(test);
  return {
    field: key,
    operator: holdsForNone ? 'notIn' : 'in',
    value: answers.filter((answer) => holdsForAnswer(test, answer) !== holdsForNone),
  };
};
