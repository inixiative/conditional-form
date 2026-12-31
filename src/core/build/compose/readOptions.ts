import { invariant, isNil } from 'es-toolkit';
import { isOptionValue } from '../../shared/isOptionValue';
import type { OptionValue } from '../../shared/types';
import { readRow } from './readRow';
import { sortByPosition } from './sortByPosition';
import type { Option } from './types';

/** Options kept as rows, or in a list on the question: objects, plain text or numbers. */
export const readOptions = (options: unknown): (Option | OptionValue)[] | undefined => {
  if (isNil(options)) return undefined;
  invariant(Array.isArray(options), `options must be a list, not ${typeof options}`);
  return sortByPosition(
    options.map((option) => (isOptionValue(option) ? option : readRow('option', option))),
  ) as (Option | OptionValue)[];
};
