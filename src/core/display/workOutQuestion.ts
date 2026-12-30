import type { ComposedQuestion } from '../shared/types';
import type { Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutEntry } from './workOutEntry';

export const workOutQuestion = (
  { type, options, showWhen }: ComposedQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  if (!holds(showWhen))
    return { status: 'hidden', value: undefined, ...(options && { options: [] }) };
  return options ? workOutChoice({ type, options, entered, holds }) : workOutEntry(type, entered);
};
