import { andCondition, type Condition } from '@inixiative/json-rules';
import { isNotNil } from 'es-toolkit';

/** One condition that holds when all the given ones do, or nothing when none is given. */
export const combineConditions = (
  ...conditions: readonly (Condition | null | undefined)[]
): Condition | undefined => {
  const given = conditions.filter(isNotNil);
  return given.length > 0 ? andCondition(given) : undefined;
};
