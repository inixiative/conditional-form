import { invariant, isNil } from 'es-toolkit';
import type { OptionValue } from '../shared/types';
import { isOptionValue } from './isOptionValue';
import { readRow } from './readRow';
import { sortByPosition } from './sortByPosition';
import type { Option } from './types';

/** Options kept as rows, or in a list on the question: objects, plain text or numbers. */
export const readOptions = (stored: unknown): (Option | OptionValue)[] | undefined => {
  if (isNil(stored)) return undefined;
  invariant(Array.isArray(stored), `options must be a list, not ${typeof stored}`);
  const options = stored.map((each) => (isOptionValue(each) ? each : readRow('option', each)));
  return sortByPosition(options) as (Option | OptionValue)[];
};
