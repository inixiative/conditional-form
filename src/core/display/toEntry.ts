import { isRealDateTime } from '../shared/isRealDateTime';
import type { ValueType } from '../shared/types';
import { singleTypeOf } from '../shared/typeTraits';

const toNumber = (stored: unknown): unknown => {
  const text = String(stored).trim();
  return text !== '' && Number.isFinite(Number(text)) ? Number(text) : stored;
};

/** A stored value as a person would have entered it, or `undefined` for a date that isn't one. A
 *  database gives a `Date` for a day, a decimal as text or an object, and an id as either type. */
export const toEntry = (type: ValueType, stored: unknown): unknown => {
  if (Array.isArray(stored)) return stored.map((each) => toEntry(type, each));
  if (stored === null) return null;
  const single = singleTypeOf(type);
  if (single === 'Json') return stored;
  if (single === 'Int' || single === 'Decimal') return toNumber(stored);
  if (stored instanceof Date && Number.isNaN(stored.getTime())) return undefined;
  const plain = stored instanceof Date ? stored.toISOString() : stored;
  if (single === 'Date' && isRealDateTime(plain)) return (plain as string).slice(0, 10);
  const isId = single === 'String' && (typeof plain === 'number' || typeof plain === 'bigint');
  return isId ? String(plain) : plain;
};
