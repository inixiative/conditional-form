import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';

/** Every condition on a question and its options. */
export const listConditions = (question: ComposedQuestion): Condition[] => [
  question.conditions,
  ...(question.options ?? []).map((option) => option.conditions),
  question.required,
  question.reask,
];
