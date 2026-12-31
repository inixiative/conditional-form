import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';

/** A question with every condition on it and its options changed. */
export const mapConditions = (
  question: ComposedQuestion,
  change: (condition: Condition) => Condition,
): ComposedQuestion => ({
  ...question,
  conditions: change(question.conditions),
  required: change(question.required),
  reask: change(question.reask),
  options: question.options?.map((option) => ({
    ...option,
    conditions: change(option.conditions),
  })),
});
