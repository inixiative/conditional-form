import { isUnanswered } from './isUnanswered';
import { pickOf } from './pickOf';
import type { AnswerValue, ComposedQuestion, OptionPick } from './types';

/** Whether a question has a default to answer it with, and offers every pick in it. */
export const canTakeDefault = (
  { default: answer }: ComposedQuestion,
  offered: readonly OptionPick[] | undefined,
): boolean => {
  if (isUnanswered(answer)) return false;
  const picks: AnswerValue[] | undefined = offered?.map(pickOf);
  return !picks || [answer].flat().every((pick) => picks.includes(pick as AnswerValue));
};
