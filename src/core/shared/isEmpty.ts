import { isNil } from 'es-toolkit';

/** Whether there is no answer in a value: nothing, a list of nothing, or text that is only spaces. */
export const isEmpty = (value: unknown): boolean => {
  const trimmed = typeof value === 'string' ? value.trim() : value;
  return isNil(trimmed) || trimmed === '' || (Array.isArray(trimmed) && trimmed.length === 0);
};
