import { attempt, isJSONValue } from 'es-toolkit';
import { isRealDate } from './isRealDate';
import { isRealDateTime } from './isRealDateTime';
import type { ValueType } from './types';
import { isListType } from './typeTraits';

const IS_ONE: Record<string, (value: unknown) => boolean> = {
  String: (value) => typeof value === 'string',
  Boolean: (value) => typeof value === 'boolean',
  Int: Number.isSafeInteger,
  Decimal: Number.isFinite,
  Date: isRealDate,
  DateTime: isRealDateTime,
  // Json nested deep enough overflows the stack, and a draft must not stop the form.
  Json: (value) => attempt(() => isJSONValue(value))[1] === true,
};

const toOrder = (end: string | number): number => (typeof end === 'number' ? end : Date.parse(end));

/** Whether a value is an answer of this type. A range has both ends, in order. */
export const isOfType = (type: ValueType, value: unknown): boolean => {
  const single = type.replace(/(\[\]|Range)$/, '');
  const isOne = IS_ONE[single];
  if (!isOne) throw new Error(`${type} is not a type of answer`);
  if (single === type) return isOne(value);
  if (!Array.isArray(value) || !value.every((each) => isOne(each))) return false;
  return isListType(type) || (value.length === 2 && toOrder(value[0]) <= toOrder(value[1]));
};
