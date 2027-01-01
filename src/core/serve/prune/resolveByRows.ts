import type { ArrayRule, Condition } from '@inixiative/json-rules';
import type { OptionRow } from './resolveByModel';

/** A test of every row that was picked, as one of the answers. It keeps its `arrayOperator`, and asks
 *  of each answer whether it is one whose row passes. */
export const resolveByRows = (
  test: Condition,
  key: string,
  rows: readonly OptionRow[],
  holds: (condition: Condition, context: unknown) => boolean,
): Condition => {
  const { field, condition, filter } = test as ArrayRule;
  const resolveEach = (each: Condition): Condition => {
    const passes = { field, arrayOperator: 'any', condition: each } as Condition;
    const value = rows.filter(({ row }) => holds(passes, [row ?? {}]));
    return { field: '$', operator: 'in', value: value.map(({ answer }) => answer) };
  };
  return {
    ...(test as ArrayRule),
    field: key,
    ...(condition !== undefined && { condition: resolveEach(condition) }),
    ...(filter !== undefined && { filter: resolveEach(filter) }),
  } as Condition;
};
