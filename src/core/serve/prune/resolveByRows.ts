import type { ArrayRule, Condition } from '@inixiative/json-rules';
import type { OptionValue } from '../../shared/types';
import type { HoldsForPick } from './resolveByModel';

/** A test of every row that was picked, as one of the answers. It keeps its `arrayOperator`, and asks
 *  of each answer whether it is one whose row passes. */
export const resolveByRows = (
  test: Condition,
  key: string,
  picks: readonly OptionValue[],
  holdsForPick: HoldsForPick,
): Condition => {
  const { field, condition, filter } = test as ArrayRule;
  const resolveEach = (each: Condition): Condition => {
    const ofOneRow = { field, arrayOperator: 'any', condition: each } as Condition;
    const value = picks.filter((pick) => holdsForPick(ofOneRow, pick));
    return { field: '$', operator: 'in', value };
  };
  return {
    ...(test as ArrayRule),
    field: key,
    ...(condition !== undefined && { condition: resolveEach(condition) }),
    ...(filter !== undefined && { filter: resolveEach(filter) }),
  } as Condition;
};
