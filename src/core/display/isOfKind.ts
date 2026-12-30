import type { ScalarQuestion } from '../shared/types';
import { isRealDate } from './isRealDate';

export const isOfKind = (
  kind: ScalarQuestion['kind'],
  value: unknown,
): value is string | number | boolean => {
  if (kind === 'boolean') return typeof value === 'boolean';
  if (kind === 'number') return typeof value === 'number' && Number.isFinite(value);
  if (kind === 'date') return isRealDate(value);
  return typeof value === 'string';
};
