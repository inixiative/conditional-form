import { omit } from 'es-toolkit';
import { findDefault } from '../shared/findDefault';
import { isBlank } from '../shared/isBlank';
import { isUnanswered } from '../shared/isUnanswered';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, DisplayedQuestion, Holds } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

/** A question with its answer, and whether it is drawn. One with a default is drawn only while it is
 *  asked again. Until then the default is the answer, whatever was entered. It is too while what was
 *  picked isn't offered, but not once the person has cleared it. */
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
  const usesDefault = !isUnanswered(fallback) && !holds(reask);
  const isPicked = options !== undefined && ![entered].flat().every(isBlank);
  const isGone = isPicked && isUnanswered(workOutChoice(type, options, entered).value);
  const given = usesDefault || entered === undefined || isGone ? fallback : entered;
  const workedOut = options ? workOutChoice(type, options, given) : workOutEntry(question, given);

  const { value } = workedOut;
  const status = usesDefault ? 'automatic' : workedOut.status;
  const required = status === 'shown' && holds(question.required);
  const unticked = type === 'Boolean' && value === false;
  const missing = required && (unticked || isUnanswered(value));
  const issue = workedOut.issue ?? (missing ? 'required' : undefined);
  return { ...rest, ...workedOut, status, required, ...(issue && { issue }) };
};
