import { isOfType } from '../shared/isOfType';
import type { SingleType } from '../shared/typeTraits';

const toOrder = (type: SingleType, end: unknown): number =>
  type === 'Date' || type === 'DateTime' ? Date.parse(end as string) : (end as number);

/** `[start, end]`, both filled in and in order. */
export const isRange = (type: SingleType, value: unknown): boolean =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((end) => isOfType(type, end)) &&
  toOrder(type, value[0]) <= toOrder(type, value[1]);
