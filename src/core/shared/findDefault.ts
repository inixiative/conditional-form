import { answerOf } from './answerOf';
import { isEmpty } from './isEmpty';
import type { AnswerValue, ComposedQuestion, IdOrValue } from './types';

/** The default of a question, or nothing when it has an answer that is none of these options. */
export const findDefault = (
  question: ComposedQuestion,
  options: readonly IdOrValue[] | undefined,
): AnswerValue | undefined => {
  const value = question.default;
  if (isEmpty(value) || !options) return value;
  const answers = options.map(answerOf);
  const chosen = answers.filter((answer) => [value].flat().includes(answer));
  if (chosen.length < [value].flat().length) return undefined;
  return Array.isArray(value) ? chosen : value;
};
