import type { ValueType } from './valueTypes';

/** Whether an answer of this type is a list, as `String[]` is. */
export const isList = (type: ValueType): boolean => type.endsWith('[]');
