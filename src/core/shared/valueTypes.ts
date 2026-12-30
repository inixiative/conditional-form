/** What an answer can be. */
export const VALUE_TYPES = [
  'String',
  'Boolean',
  'Int',
  'Decimal',
  'Date',
  'DateTime',
  'Json',
  'String[]',
  'Int[]',
  'IntRange',
  'DecimalRange',
  'DateRange',
  'DateTimeRange',
] as const;

export type ValueType = (typeof VALUE_TYPES)[number];
