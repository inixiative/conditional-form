import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';

/** Whether a condition holds. An absent one always does. */
export const passes = (
  condition: Condition | undefined,
  data: Record<string, unknown>,
  checkOptions?: CheckOptions,
): boolean => condition === undefined || check(condition, data, checkOptions) === true;
