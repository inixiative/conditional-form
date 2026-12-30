import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../src';

export const answered = (key: string, test: Record<string, unknown>): Condition =>
  ({ field: key, ...test }) as Condition;

export const answerIs = (key: string, value: unknown): Condition =>
  answered(key, { operator: 'equals', value });

export const organizationIs = (field: string, value: unknown): Condition =>
  answerIs(`tenant:Organization.${field}`, value);

export const text = (key: string, rest: Partial<ComposedQuestion> = {}): ComposedQuestion => ({
  key,
  type: 'String',
  input: 'text',
  label: key,
  showWhen: true,
  requiredWhen: false,
  ...rest,
});

export const checkbox = (key: string, rest: Partial<ComposedQuestion> = {}): ComposedQuestion =>
  text(key, { type: 'Boolean', input: 'checkbox', ...rest });

/** A question whose options are picked by the names given, each with when it is offered. */
export const choice = (
  key: string,
  options: Record<string, Condition | undefined>,
  rest: Partial<ComposedQuestion> = {},
): ComposedQuestion =>
  text(key, {
    input: 'select',
    options: Object.entries(options).map(([id, showWhen]) => ({
      id,
      label: id,
      showWhen: showWhen ?? true,
    })),
    ...rest,
  });

export const several = { type: 'String[]', input: 'checkboxes' } as const;

/** A form that asks each question once, as it is. */
export const formOf = (questions: readonly ComposedQuestion[]) => ({
  id: 'form',
  questions: questions.map(({ requiredWhen, ...question }) => ({ question, requiredWhen })),
});
