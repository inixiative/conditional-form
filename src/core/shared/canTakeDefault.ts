import { isUnanswered } from './isUnanswered';
import { pickOf } from './pickOf';
import type { AnswerValue, ComposedQuestion, OptionPick } from './types';

/** Whether a question has a default to answer it with, and every pick in it is one of these options. */
export const canTakeDefault = (
  question: ComposedQuestion,
  options: readonly OptionPick[] | undefined,
): boolean => {
  if (isUnanswered(question.default)) return false;
  const picks: AnswerValue[] | undefined = options?.map(pickOf);
  return !picks || [question.default].flat().every((pick) => picks.includes(pick as AnswerValue));
};
