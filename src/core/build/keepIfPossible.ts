import type { Condition } from '@inixiative/json-rules';

/** A question or option with its conditions rewritten, or nothing when they can never hold. */
export const keepIfPossible = <Value extends { conditions: Condition }>(
  value: Value,
  apply: (condition: Condition) => Condition,
): Value | undefined => {
  const conditions = apply(value.conditions);
  return conditions === false ? undefined : { ...value, conditions };
};
