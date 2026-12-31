import { findDefault } from '../shared/findDefault';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

/** A question's answer: what was entered, or its default when nothing was. A default that is never
 *  asked again can't be changed. */
export const workOutQuestion = (
  question: ComposedQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const { type, conditions, reask } = question;
  if (!holds(conditions))
    return { status: 'hidden', value: undefined, ...(question.options && { options: [] }) };
  const options = question.options
    ?.filter((option) => holds(option.conditions))
    .map(({ conditions: _, ...option }): DisplayedOption => option);
  const fallback = findDefault(question, options);
  const isLocked = reask === false && fallback !== undefined;
  const value = isLocked || entered === undefined ? fallback : entered;
  return options ? workOutChoice(type, options, value) : workOutEntry(question, value);
};
