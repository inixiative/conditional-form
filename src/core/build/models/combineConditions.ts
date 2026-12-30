import type { Condition } from '@inixiative/json-rules';

/** One condition that needs all of these. An absent one, `null` or `true` asks for nothing. */
export const combineConditions = (
  conditions: readonly (Condition | null | undefined)[],
): Condition | undefined => {
  const needed = conditions.filter(
    (condition): condition is Condition =>
      condition !== undefined && condition !== null && condition !== true,
  );
  if (needed.includes(false)) return false;
  return needed.length > 1 ? { all: needed } : needed[0];
};
