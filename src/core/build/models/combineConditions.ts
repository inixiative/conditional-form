import { andCondition, type Condition } from '@inixiative/json-rules';
import { isNotNil } from 'es-toolkit';

/** One condition that needs all of these. An absent one, `null` or `true` asks for nothing. */
export const combineConditions = (
  conditions: readonly (Condition | null | undefined)[],
): Condition | undefined => {
  const needed = andCondition(conditions.filter(isNotNil));
  return needed === true ? undefined : needed;
};
