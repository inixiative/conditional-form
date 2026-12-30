import { sortBy } from 'es-toolkit';

/** Those without a position come last, as they were. */
export const sortByPosition = <Row extends { position?: unknown }>(rows: readonly Row[]): Row[] =>
  sortBy(rows, [({ position }) => position ?? Number.POSITIVE_INFINITY]);
