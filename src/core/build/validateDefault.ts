import { invariant } from 'es-toolkit';
import type { ValueType } from '../shared/valueTypes';

const JSON_TYPES: Record<string, string> = {
  String: 'string',
  Boolean: 'boolean',
  Int: 'number',
  Float: 'number',
  DateTime: 'string',
};

export const validateDefault = (key: string, type: ValueType, value: unknown): void => {
  const single = type.replace('[]', '');
  const isSuited =
    Array.isArray(value) === (single !== type) &&
    [value].flat().every((each) => typeof each === JSON_TYPES[single]);
  invariant(isSuited, `the default of ${key}, ${JSON.stringify(value)}, is not a ${type}`);
};
