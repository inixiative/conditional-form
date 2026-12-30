import { isRealDateTime } from '../shared/isRealDateTime';
import type { ValueType } from '../shared/types';
import { singleTypeOf } from '../shared/typeTraits';

const NUMBER = /^-?\d+(\.\d+)?$/;

/** A stored value as a person would have entered it. A database gives a `Date` for a day and a
 *  decimal as text or an object of its own. */
export const toEntry = (type: ValueType, stored: unknown): unknown => {
  if (Array.isArray(stored)) return stored.map((each) => toEntry(type, each));
  const single = singleTypeOf(type);
  if (single === 'Json') return stored;
  const plain = stored instanceof Date ? stored.toISOString() : stored;
  if (single === 'Date' && isRealDateTime(plain)) return (plain as string).slice(0, 10);
  if (single !== 'Decimal' || typeof plain === 'number' || plain === null) return plain;
  const text = String(plain);
  return NUMBER.test(text) ? Number(text) : plain;
};
