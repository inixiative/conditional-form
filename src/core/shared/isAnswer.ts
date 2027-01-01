import type { Input } from './inputs';
import { isList } from './isList';
import { isRealDate } from './isRealDate';
import { isRealDateTime } from './isRealDateTime';
import type { AnswerValue } from './types';
import type { ValueType } from './valueTypes';

const IS_ONE: Record<string, (value: unknown) => boolean> = {
  String: (value) => typeof value === 'string',
  Boolean: (value) => typeof value === 'boolean',
  Int: Number.isSafeInteger,
  Float: Number.isFinite,
  DateTime: (value) => isRealDate(value) || isRealDateTime(value),
};

const toOrder = (end: unknown): number => (typeof end === 'number' ? end : Date.parse(String(end)));

/** Whether a value answers a question of this type. A range has both ends, in order. */
export const isAnswer = (
  { type, input }: { type: ValueType; input: Input },
  value: unknown,
): value is AnswerValue => {
  const isOne = IS_ONE[type.replace('[]', '')] as (value: unknown) => boolean;
  if (!isList(type)) return isOne(value);
  if (!Array.isArray(value) || !value.every(isOne)) return false;
  return input !== 'range' || (value.length === 2 && toOrder(value[0]) <= toOrder(value[1]));
};
