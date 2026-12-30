import type { FoundModel } from './findModel';

export const idFieldOf = ({ fields }: FoundModel): string =>
  Object.entries(fields).find(([, field]) => 'isId' in field && field.isId)?.[0] ?? 'id';
