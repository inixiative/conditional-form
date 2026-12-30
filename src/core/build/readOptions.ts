import { isNil } from 'es-toolkit';
import type { OptionValue } from '../shared/types';
import { isOptionValue } from './isOptionValue';
import { readRow } from './readRow';
import { sortByPosition } from './sortByPosition';
import type { Option } from './types';

/** Options kept as rows, or in a list on the question: objects, plain text or numbers. */
export const readOptions = (options: unknown): (Option | OptionValue)[] | undefined => {
  if (isNil(options)) return undefined;
  if (!Array.isArray(options)) throw new Error(`options must be a list, not ${typeof options}`);
  if (options.every(isOptionValue)) return options;
  return sortByPosition(options.map((option) => readRow('option', option))) as unknown as Option[];
};
