import type { FoundModel } from './findModel';
import type { Row } from './types';

/** A column of a row, refusing a row that was loaded without it. */
export const readColumn = ({ name }: FoundModel, row: Row, column: string): unknown => {
  if (row[column] === undefined) throw new Error(`a row of ${name} was loaded without ${column}`);
  return row[column];
};
