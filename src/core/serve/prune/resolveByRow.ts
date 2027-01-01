import type { Condition } from '@inixiative/json-rules';
import type { OptionRow } from './resolveByModel';

/** A test of the one row that was picked, as one of the answer. Without an answer there is no row, and
 *  a test that holds then becomes a `notIn`. */
export const resolveByRow = (
  test: Condition,
  key: string,
  rows: readonly OptionRow[],
  holds: (condition: Condition, context: unknown) => boolean,
): Condition => {
  const holdsForNone = holds(test, undefined);
  const value = rows.filter(({ row }) => holds(test, row) !== holdsForNone);
  return {
    field: key,
    operator: holdsForNone ? 'notIn' : 'in',
    value: value.map(({ answer }) => answer),
  };
};
