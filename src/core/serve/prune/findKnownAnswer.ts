import { answerOf } from '../../shared/answerOf';
import { findDefault } from '../../shared/findDefault';
import { isEmpty } from '../../shared/isEmpty';
import { isList } from '../../shared/isList';
import type { AnswerValue, ComposedQuestion } from '../../shared/types';

/** The answer a question has whatever is entered: its default, or the one option left. */
export const findKnownAnswer = (question: ComposedQuestion): AnswerValue | undefined => {
  const { conditions, reask, type, options } = question;
  if (conditions !== true) return undefined;
  const alwaysOffered = options?.filter((option) => option.conditions === true);
  const answer = findDefault(question, alwaysOffered);
  if (reask === false && !isEmpty(answer)) return answer;
  const [option] = alwaysOffered ?? [];
  return option && options?.length === 1 && !isList(type) ? answerOf(option) : undefined;
};
