import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { keepIfPossible } from './keepIfPossible';

/** A question with the options this person can have, or nothing when it can never show. */
export const keepQuestion = (
  question: ComposedQuestion,
  apply: (condition: Condition) => Condition,
): ComposedQuestion | undefined => {
  const possible = keepIfPossible(question, apply);
  if (!possible) return undefined;
  const kept = { ...possible, reask: apply(question.reask) };
  if (!kept.options) return kept;
  const options = kept.options.flatMap((option) => keepIfPossible(option, apply) ?? []);
  return options.length > 0 ? { ...kept, options } : undefined;
};
