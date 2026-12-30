import type { Condition } from '@inixiative/json-rules';
import type { FormQuestion } from '../shared/types';
import { keepIfShown } from './keepIfShown';

/** A question with the options this person can have, or nothing when it can never show. */
export const keepQuestion = (
  question: FormQuestion,
  apply: (condition: Condition) => Condition,
): FormQuestion | undefined => {
  const shown = keepIfShown(question, apply);
  if (!shown || !('options' in shown)) return shown;
  const options = shown.options.flatMap((option) => keepIfShown(option, apply) ?? []);
  return options.length > 0 ? { ...shown, options } : undefined;
};
