import type { ComposedQuestion } from '../shared/types';
import type { Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

export const workOutQuestion = (
  question: ComposedQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const { type, options, showWhen } = question;
  if (!holds(showWhen))
    return { status: 'hidden', value: undefined, ...(options && { options: [] }) };
  return options ? workOutChoice(question, entered, holds) : workOutEntry(type, entered);
};
