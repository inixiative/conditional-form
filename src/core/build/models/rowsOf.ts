import type { ModelRows, Row } from './types';

export const rowsOf = (data: ModelRows, model: string): readonly Row[] => {
  const rows = Object.hasOwn(data, model) ? data[model] : undefined;
  if (!rows) throw new Error(`the data has no ${model}`);
  return rows;
};
