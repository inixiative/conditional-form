import { isUnanswered } from './isUnanswered';
import { pickOf } from './pickOf';
import type { AnswerValue, ComposedQuestion, OptionPick } from './types';

/** The default of a question, or nothing when a pick in it is none of these options. */
export const findDefault = (
  question: ComposedQuestion,
  options: readonly OptionPick[] | undefined,
): AnswerValue | undefined => {
  const value = question.default;
  if (isUnanswered(value) || !options) return value;
  const picks = options.map(pickOf);
  const chosen = picks.filter((pick) => [value].flat().includes(pick));
  if (chosen.length < [value].flat().length) return undefined;
  return Array.isArray(value) ? chosen : value;
};
