import { canTakeDefault } from '../shared/canTakeDefault';
import type { ComposedQuestion } from '../shared/types';
import type { Holds, OfferedOption, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

export const workOutQuestion = (
  question: ComposedQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const { type, conditions, reask, default: answer } = question;
  if (!holds(conditions))
    return { status: 'hidden', value: undefined, ...(question.options && { options: [] }) };
  const options = question.options
    ?.filter((option) => holds(option.conditions))
    .map(({ conditions: _, ...option }): OfferedOption => option);
  if (canTakeDefault(question, options) && !holds(reask))
    return { status: 'automatic', value: answer, ...(options && { options }) };
  const given = entered === undefined ? answer : entered;
  return options ? workOutChoice(type, options, given) : workOutEntry(question, given);
};
