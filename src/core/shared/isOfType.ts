import { isJSONValue } from 'es-toolkit';
import { isRealDate } from './isRealDate';
import { isRealDateTime } from './isRealDateTime';
import type { SingleType } from './typeTraits';

export const isOfType = (type: SingleType, value: unknown): boolean => {
  switch (type) {
    case 'String':
      return typeof value === 'string';
    case 'Boolean':
      return typeof value === 'boolean';
    case 'Int':
      return Number.isSafeInteger(value);
    case 'Decimal':
      return Number.isFinite(value);
    case 'Date':
      return isRealDate(value);
    case 'DateTime':
      return isRealDateTime(value);
    case 'Json':
      return isJSONValue(value);
  }
};
