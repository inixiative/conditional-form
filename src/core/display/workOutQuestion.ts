import type { FormQuestion } from '../shared/types';
import type { Holds, WorkedOutQuestion } from './types';
import { workOutChoice } from './workOutChoice';
import { workOutScalar } from './workOutScalar';

export const workOutQuestion = (
  question: FormQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const applies = holds(question.showWhen);
  if ('options' in question) {
    if (!applies) return { status: 'hidden', value: undefined, options: [] };
    return workOutChoice(question, entered, holds);
  }
  return applies ? workOutScalar(question, entered) : { status: 'hidden', value: undefined };
};
