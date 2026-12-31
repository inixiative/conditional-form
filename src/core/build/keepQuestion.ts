import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { keepIfPossible } from './keepIfPossible';

/** A question with the options this person can have, or nothing when it can never show. */
export const keepQuestion = (
  question: ComposedQuestion,
  apply: (condition: Condition) => Condition,
): ComposedQuestion | undefined => {
  const kept = keepIfPossible(question, apply);
  if (!kept) return undefined;
  const reask = apply(question.reask);
  if (!kept.options) return { ...kept, reask };
  const options = kept.options.flatMap((option) => {
    const isEverOffered = apply({ all: [question.conditions, option.conditions] }) !== false;
    return (isEverOffered && keepIfPossible(option, apply)) || [];
  });
  return options.length > 0 ? { ...kept, reask, options } : undefined;
};
