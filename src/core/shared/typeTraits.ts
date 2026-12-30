import type { ValueType } from './types';

export type SingleType = 'String' | 'Boolean' | 'Int' | 'Decimal' | 'Date' | 'DateTime' | 'Json';

export const isListType = (type: ValueType): boolean => type.endsWith('[]');

export const isRangeType = (type: ValueType): boolean => type.endsWith('Range');

/** The type of one value of a list, or of one end of a range. */
export const singleTypeOf = (type: ValueType): SingleType =>
  type.replace(/(\[\]|Range)$/, '') as SingleType;
