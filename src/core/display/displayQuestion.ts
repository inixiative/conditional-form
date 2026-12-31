import { omit } from 'es-toolkit';
import { findDefault } from '../shared/findDefault';
import { isUnanswered } from '../shared/isUnanswered';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, DisplayedQuestion, Holds } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

/** A question with its answer, and whether it is drawn. The answer is what was entered, or the
 *  default when nothing was. One with a default is drawn only without an answer, or to ask again. */
export const displayQuestion = (
  question: ComposedQuestion,
  entered: unknown,
  holds: Holds,
): DisplayedQuestion => {
  const { type, conditions, reask } = question;
  const rest = omit(question, ['conditions', 'required', 'default', 'reask', 'options']);
  if (!holds(conditions)) {
    const none = question.options && { options: [] };
    return { ...rest, status: 'hidden', value: undefined, required: false, ...none };
  }
  const options = question.options
    ?.filter((option) => holds(option.conditions))
    .map(({ conditions: _, ...option }): DisplayedOption => option);
  const fallback = findDefault(question, options);
  // A default that is never asked again can't be changed.
  const isLocked = reask === false && fallback !== undefined;
  const given = isLocked || entered === undefined ? fallback : entered;
  const workedOut = options ? workOutChoice(type, options, given) : workOutEntry(question, given);

  const { value } = workedOut;
  const isDone =
    !isUnanswered(fallback) && !isUnanswered(value) && !workedOut.issue && !holds(reask);
  const status = workedOut.status === 'shown' && isDone ? 'automatic' : workedOut.status;
  const required = status === 'shown' && holds(question.required);
  const unticked = type === 'Boolean' && value === false;
  const missing = required && (unticked || isUnanswered(value));
  const issue = workedOut.issue ?? (missing ? 'required' : undefined);
  return { ...rest, ...workedOut, status, required, ...(issue && { issue }) };
};
