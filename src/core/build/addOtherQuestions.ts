import type { FormQuestion } from '../shared/types';
import { isListType, singleTypeOf } from '../shared/typeTraits';

const OTHER = 'other';

/** Replaces `other: true` with what it stands for: one more option, and a text question after it. */
export const addOtherQuestions = (questions: readonly FormQuestion[]): FormQuestion[] =>
  questions.flatMap((question) => {
    const { other, ...rest } = question;
    if (!other) return [rest];
    if (!question.options || singleTypeOf(question.type) !== 'String') return [question];
    const operator = isListType(question.type) ? 'contains' : 'equals';
    return [
      { ...rest, options: [...question.options, { value: OTHER, label: 'Other' }] },
      {
        key: `${question.key}Other`,
        type: 'String',
        input: 'text',
        label: `${question.label}: other`,
        showWhen: { field: question.key, operator, value: OTHER },
        requiredWhen: true,
      },
    ];
  });
