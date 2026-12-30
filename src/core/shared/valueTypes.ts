/** What an answer can be: the names `@inixiative/field-map` gives to what JSON holds. */
export const VALUE_TYPES = [
  'String',
  'Boolean',
  'Int',
  'Float',
  'DateTime',
  'String[]',
  'Boolean[]',
  'Int[]',
  'Float[]',
  'DateTime[]',
] as const;

export type ValueType = (typeof VALUE_TYPES)[number];
