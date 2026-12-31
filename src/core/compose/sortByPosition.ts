import { invariant, isNil, sortBy } from 'es-toolkit';

/** Those without a position come last, as they were. A Decimal compares as text until it is a number. */
export const sortByPosition = <Row>(rows: readonly Row[]): Row[] =>
  sortBy(rows as readonly object[], [
    (row) => {
      const { position } = row as { position?: unknown };
      const order = isNil(position) ? Number.POSITIVE_INFINITY : Number(position);
      invariant(!Number.isNaN(order), `the position ${position} is not a number`);
      return order;
    },
  ]) as Row[];
