import type { ArrayRule, Condition } from '@inixiative/json-rules';
import type { OptionValue } from '../../shared/types';
import type { HoldsForAnswer } from './resolveByModel';

/** Turns a test of the rows of several answers into a test of the answers. It keeps its
 *  `arrayOperator`, and asks of each answer whether it is one whose row passes. */
export const resolveByRows = (
  test: Condition,
  key: string,
  answers: readonly OptionValue[],
  holdsForAnswer: HoldsForAnswer,
): Condition => {
  const { field, condition, filter } = test as ArrayRule;
  const resolveEach = (each: Condition): Condition => {
    const ofOneRow = { field, arrayOperator: 'any', condition: each } as Condition;
    const value = answers.filter((answer) => holdsForAnswer(ofOneRow, answer));
    return { field: '$', operator: 'in', value };
  };
  return {
    ...(test as ArrayRule),
    field: key,
    ...(condition !== undefined && { condition: resolveEach(condition) }),
    ...(filter !== undefined && { filter: resolveEach(filter) }),
  } as Condition;
};
