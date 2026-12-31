import { pathSegments } from '@inixiative/json-rules';
import { isPlainObject } from 'es-toolkit';
import { sortBy } from 'es-toolkit/compat';

const withNull = (value: unknown, [segment, ...rest]: string[]): unknown => {
  if (segment === undefined) return value ?? null;
  if (value !== undefined && !isPlainObject(value)) return value;
  return { ...value, [segment]: withNull(value?.[segment], rest) };
};

/** A copy of the row with null where it has nothing at these paths: known to be empty, where a gap
 *  would read as not known yet. */
export const nullWhereMissing = (
  row: Record<string, unknown>,
  paths: readonly string[],
): Record<string, unknown> =>
  sortBy(paths.map(pathSegments), 'length').reduce<unknown>(withNull, row) as Record<
    string,
    unknown
  >;
