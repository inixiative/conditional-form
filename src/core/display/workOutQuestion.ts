import type { FormQuestion } from '../shared/types';
import type { Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

export const workOutQuestion = (
  question: FormQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const { type, options, showWhen } = question;
  if (!holds(showWhen))
    return { status: 'hidden', value: undefined, ...(options && { options: [] }) };
  return options
    ? workOutChoice({ type, options, entered, holds })
    : workOutEntry(question, entered);
};
