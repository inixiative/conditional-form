import { findDefault } from '../../shared/findDefault';
import { isUnanswered } from '../../shared/isUnanswered';
import { pickOf } from '../../shared/pickOf';
import type { AnswerValue, ComposedQuestion } from '../../shared/types';

/** The answer a question has whatever is entered: its default, or the one option left. */
export const findKnownAnswer = (question: ComposedQuestion): AnswerValue | undefined => {
  const { conditions, reask, type, options } = question;
  if (conditions !== true) return undefined;
  const alwaysOffered = options?.filter((option) => option.conditions === true);
  const answer = findDefault(question, alwaysOffered);
  if (reask === false && !isUnanswered(answer)) return answer;
  const [option] = alwaysOffered ?? [];
  return option && options?.length === 1 && !type.endsWith('[]') ? pickOf(option) : undefined;
};
