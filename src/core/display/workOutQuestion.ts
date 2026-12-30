import { canTakeDefault } from '../shared/canTakeDefault';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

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
  if (canTakeDefault(question, options) && !holds(reask))
    return { status: 'automatic', value: question.default, ...(options && { options }) };
  const value = entered === undefined ? question.default : entered;
  return options ? workOutChoice(type, options, value) : workOutEntry(question, value);
};
