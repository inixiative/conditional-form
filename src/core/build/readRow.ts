import { isNil, mapValues } from 'es-toolkit';
import { get, isObject } from 'es-toolkit/compat';
import { COLUMNS, type Column, type Part } from './columns';
import { formModels } from './engineGlobals';

/** One of your rows by our column names. Throws when it lacks what every row of its kind has: it
 *  was not loaded, or the settings point somewhere else. */
export const readRow = <P extends Part>(part: P, row: unknown): Record<Column<P>, unknown> => {
  if (!isObject(row)) throw new Error(`a ${part} must be a row, not ${row}`);
  const columns: Readonly<Record<string, string>> = formModels()[part]?.columns ?? {};
  return mapValues(COLUMNS[part] as Record<Column<P>, boolean>, (isNeeded, name) => {
    const path = columns[name] ?? name;
    const value: unknown = get(row, path);
    if (isNeeded && isNil(value)) throw new Error(`a ${part} has no ${path}`);
    return value;
  });
};
