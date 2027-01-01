import type { Condition } from '@inixiative/json-rules';
import type { OptionValue } from '../../shared/types';
import type { HoldsForPick } from './resolveByModel';

/** A test of the one row that was picked, as one of the answer. Without an answer there is no row, and
 *  a test that holds then becomes a `notIn`. */
export const resolveByRow = (
  test: Condition,
  key: string,
  picks: readonly OptionValue[],
  holdsForPick: HoldsForPick,
): Condition => {
  const holdsForNone = holdsForPick(test);
  return {
    field: key,
    operator: holdsForNone ? 'notIn' : 'in',
    value: picks.filter((pick) => holdsForPick(test, pick) !== holdsForNone),
  };
};
