import type { Condition } from '@inixiative/json-rules';

/** A question or option with its show condition rewritten, or nothing when it can never show. */
export const keepIfShown = <Value extends { showWhen?: Condition }>(
  value: Value,
  apply: (condition: Condition) => Condition,
): Value | undefined => {
  if (value.showWhen === undefined) return value;
  const showWhen = apply(value.showWhen);
  return showWhen === false ? undefined : { ...value, showWhen };
};
