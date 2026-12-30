/** What the library reads from each part of a stored form, by its own names. `true`: a row without
 *  it is refused. */
export const COLUMNS = {
  form: { formQuestions: true },
  formQuestion: {
    question: true,
    position: false,
    description: false,
    conditions: false,
    requiredWhen: false,
    presetValue: false,
  },
  question: {
    key: true,
    type: true,
    input: true,
    label: true,
    description: false,
    conditions: false,
    options: false,
  },
  option: {
    id: false,
    value: false,
    label: true,
    description: false,
    position: false,
    conditions: false,
  },
} as const;

export type Part = keyof typeof COLUMNS;
export type Column<P extends Part> = keyof (typeof COLUMNS)[P] & string;
