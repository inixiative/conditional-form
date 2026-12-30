import { omit } from 'es-toolkit';
import { isUnanswered } from '../shared/isUnanswered';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedQuestion, Holds, WorkedOutQuestion } from './types';

/** A worked-out question with what is drawn, and whether an answer is still missing. */
export const displayQuestion = (
  question: ComposedQuestion,
  workedOut: WorkedOutQuestion,
  holds: Holds,
): DisplayedQuestion => {
  const { status, value } = workedOut;
  const required = status === 'shown' && holds(question.required);
  const unticked = question.type === 'Boolean' && value === false;
  const missing = required && (unticked || isUnanswered(value));
  const issue = workedOut.issue ?? (missing ? 'required' : undefined);
  const drawn = omit(question, ['conditions', 'required', 'default', 'reask', 'options']);
  return { ...drawn, ...workedOut, required, ...(issue && { issue }) };
};
