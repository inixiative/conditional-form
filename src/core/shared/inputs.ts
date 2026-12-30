/** How an answer can be entered. */
export const INPUTS = [
  'text',
  'textarea',
  'email',
  'number',
  'slider',
  'checkbox',
  'toggle',
  'radio',
  'select',
  'checkboxes',
  'multiSelect',
  'list',
  'date',
  'dateTime',
  'range',
] as const;

export type Input = (typeof INPUTS)[number];
