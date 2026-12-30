import { readOwnPath } from '@inixiative/json-rules';
import { invariant, isNil, mapValues } from 'es-toolkit';
import { COLUMNS, type Column, type Part } from './columns';
import { formModels } from './engineGlobals';

/** One of your rows by our column names, with empty text as absent. Throws when it lacks what every
 *  row of its kind has: it was not loaded, or the settings point somewhere else. */
export const readRow = <P extends Part>(part: P, row: unknown): Record<Column<P>, unknown> => {
  invariant(typeof row === 'object' && row, `a row was expected for ${part}, not ${row}`);
  const columns: Readonly<Record<string, string>> = formModels()[part]?.columns ?? {};
  return mapValues(COLUMNS[part] as Record<Column<P>, boolean>, (isNeeded, name) => {
    const path = columns[name] ?? name;
    const stored: unknown = readOwnPath(row, path);
    const value = stored === '' ? undefined : stored;
    invariant(!isNeeded || !isNil(value), `a ${part} has no ${path}`);
    return value;
  });
};
