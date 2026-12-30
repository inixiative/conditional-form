import type { Condition } from '@inixiative/json-rules';
import type { ChoiceQuestion, DisplayedForm, FormQuestion } from '../src';

type Test = { operator: string; value?: unknown };

export const answered = (questionId: string, test: Test, arrayOperator = 'any'): Condition =>
  ({
    field: 'answers',
    arrayOperator,
    condition: {
      all: [
        { field: 'question.id', operator: 'equals', value: questionId },
        { field: 'value', ...test },
      ],
    },
  }) as Condition;

export const answerIs = (questionId: string, value: unknown): Condition =>
  answered(questionId, { operator: 'equals', value });

export const organizationIs = (field: string, value: unknown): Condition =>
  ({ field: `tenant:Organization.${field}`, operator: 'equals', value }) as Condition;

export const text = (questionId: string, rest: Partial<FormQuestion> = {}): FormQuestion =>
  ({ questionId, kind: 'text', label: questionId, ...rest }) as FormQuestion;

export const checkbox = (questionId: string, rest: Partial<FormQuestion> = {}): FormQuestion =>
  ({ questionId, kind: 'boolean', label: questionId, ...rest }) as FormQuestion;

export const choice = (
  questionId: string,
  options: Record<string, Condition | undefined>,
  rest: Partial<ChoiceQuestion> = {},
): ChoiceQuestion => ({
  questionId,
  kind: 'choice',
  label: questionId,
  options: Object.entries(options).map(([optionId, showWhen]) => ({
    optionId,
    label: optionId,
    ...(showWhen !== undefined && { showWhen }),
  })),
  ...rest,
});

export const questionIn = <Question extends { questionId: string }>(
  form: DisplayedForm<Question>,
  questionId: string,
): Question => {
  const question = form.questions.find((each) => each.questionId === questionId);
  if (!question) throw new Error(`no question ${questionId}`);
  return question;
};
