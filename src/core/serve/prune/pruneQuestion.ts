import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../../shared/types';

/** The question with what is left of its conditions and options, or nothing when it never shows. */
export const pruneQuestion = (
  question: ComposedQuestion,
  resolve: (condition: Condition) => Condition,
): ComposedQuestion | undefined => {
  const conditions = resolve(question.conditions);
  if (conditions === false) return undefined;
  const options = question.options
    ?.map((option) => ({ ...option, conditions: resolve(option.conditions) }))
    .filter((option) => option.conditions !== false);
  if (options?.length === 0) return undefined;
  return {
    ...question,
    conditions,
    options,
    required: resolve(question.required),
    reask: resolve(question.reask),
  };
};
