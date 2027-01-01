import { isEmptyValue } from '@inixiative/json-rules';

/** Whether there is no answer in a value: nothing, a list of nothing, or text that is only spaces. */
export const isEmpty = (value: unknown): boolean =>
  isEmptyValue(typeof value === 'string' ? value.trim() : value);
