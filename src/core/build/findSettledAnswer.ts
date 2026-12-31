import { canTakeDefault } from '../shared/canTakeDefault';
import { pickOf } from '../shared/pickOf';
import type { AnswerValue, ComposedQuestion } from '../shared/types';

/** The answer a question has whatever this person enters: its default, or the one option left. */
export const findSettledAnswer = (question: ComposedQuestion): AnswerValue | undefined => {
  const { conditions, reask, type, options } = question;
  if (conditions !== true) return undefined;
  const alwaysOffered = options?.filter((option) => option.conditions === true);
  if (reask === false && canTakeDefault(question, alwaysOffered)) return question.default;
  const [option] = alwaysOffered ?? [];
  return option && options?.length === 1 && !type.endsWith('[]') ? pickOf(option) : undefined;
};
