import { omit } from 'es-toolkit';
import { findDefault } from '../shared/findDefault';
import { isUnanswered } from '../shared/isUnanswered';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedQuestion, Holds, WorkedOutQuestion } from './types';

/** A worked-out question with whether it is drawn, and whether an answer is still missing. One with
 *  a default is drawn only while it has no answer, or is asked again. */
export const displayQuestion = (
  question: ComposedQuestion,
  workedOut: WorkedOutQuestion,
  holds: Holds,
): DisplayedQuestion => {
  const { value, options } = workedOut;
  const hasDefault = !isUnanswered(findDefault(question, options));
  const isDone = hasDefault && !isUnanswered(value) && !workedOut.issue && !holds(question.reask);
  const status = workedOut.status === 'shown' && isDone ? 'automatic' : workedOut.status;
  const required = status === 'shown' && holds(question.required);
  const unticked = question.type === 'Boolean' && value === false;
  const missing = required && (unticked || isUnanswered(value));
  const issue = workedOut.issue ?? (missing ? 'required' : undefined);
  return {
    ...omit(question, ['conditions', 'required', 'default', 'reask', 'options']),
    ...workedOut,
    status,
    required,
    ...(issue && { issue }),
  };
};
