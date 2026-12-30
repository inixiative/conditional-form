import type { Condition } from '@inixiative/json-rules';
import type { DisplayedForm, FormQuestion } from '../src';

export const answered = (key: string, test: Record<string, unknown>): Condition =>
  ({ field: key, ...test }) as Condition;

export const answerIs = (key: string, value: unknown): Condition =>
  answered(key, { operator: 'equals', value });

export const organizationIs = (field: string, value: unknown): Condition =>
  answerIs(`tenant:Organization.${field}`, value);

export const text = (key: string, rest: Partial<FormQuestion> = {}): FormQuestion => ({
  key,
  type: 'String',
  input: 'text',
  label: key,
  ...rest,
});

export const checkbox = (key: string, rest: Partial<FormQuestion> = {}): FormQuestion =>
  text(key, { type: 'Boolean', input: 'checkbox', ...rest });

export const choice = (
  key: string,
  options: Record<string, Condition | undefined>,
  rest: Partial<FormQuestion> = {},
): FormQuestion =>
  text(key, {
    input: 'select',
    options: Object.entries(options).map(([value, showWhen]) => ({
      value,
      label: value,
      ...(showWhen !== undefined && { showWhen }),
    })),
    ...rest,
  });

export const several = { type: 'String[]', input: 'checkboxes' } as const;

export const questionIn = <Question extends { key: string }>(
  form: DisplayedForm<Question>,
  key: string,
): Question => {
  const question = form.questions.find((each) => each.key === key);
  if (!question) throw new Error(`no question ${key}`);
  return question;
};
