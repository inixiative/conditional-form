import { invariant, isNil, sortBy } from 'es-toolkit';
import { get } from 'es-toolkit/compat';

/** Those without a position come last, as they were. A Decimal compares as text until it is a number. */
export const sortByPosition = <Row>(rows: readonly Row[]): Row[] =>
  sortBy(
    rows.map((row) => ({ row, position: get(row, 'position') as unknown })),
    [
      ({ position }) => {
        const order = isNil(position) ? Number.POSITIVE_INFINITY : Number(position);
        invariant(!Number.isNaN(order), `the position ${position} is not a number`);
        return order;
      },
    ],
  ).map(({ row }) => row);
