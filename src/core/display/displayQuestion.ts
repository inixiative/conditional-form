import type { ComposedQuestion } from '../shared/types';
import { isUnanswered } from './isUnanswered';
import type { DisplayedQuestion, Holds, WorkedOutQuestion } from './types';

/** A worked-out question with what is drawn, and whether an answer is still missing. */
export const displayQuestion = (
  { showWhen: _, requiredWhen, ...question }: ComposedQuestion,
  workedOut: WorkedOutQuestion,
  holds: Holds,
): DisplayedQuestion => {
  const { status, value } = workedOut;
  const required = status === 'shown' && requiredWhen !== undefined && holds(requiredWhen);
  const unticked = question.type === 'Boolean' && value === false;
  const missing = required && (unticked || isUnanswered(question.type, value));
  const issue = workedOut.issue ?? (missing ? 'required' : undefined);
  return { ...question, ...workedOut, required, ...(issue && { issue }) } as DisplayedQuestion;
};
