import type { ValueType } from './types';

export const isListType = (type: ValueType): boolean => type.endsWith('[]');

export const isRangeType = (type: ValueType): boolean => type.endsWith('Range');
