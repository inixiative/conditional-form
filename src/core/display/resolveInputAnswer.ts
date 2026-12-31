import { isAnswer } from '../shared/isAnswer';
import { isEmpty } from '../shared/isEmpty';
import type { ComposedQuestion } from '../shared/types';
import type { ResolvedAnswer } from './types';

/** The answer to a question without options: what was entered, if it is of the question's type. */
export const resolveInputAnswer = (question: ComposedQuestion, draft: unknown): ResolvedAnswer => {
  const { type, input } = question;
  const untouched = type === 'Boolean' ? false : undefined;
  const value = Array.isArray(draft) ? draft.filter((each) => !isEmpty(each)) : draft;
  if (isEmpty(value)) return { status: 'shown', value: untouched };
  if (isAnswer(question, value)) return { status: 'shown', value };
  const issue = input === 'range' ? 'invalidRange' : 'invalidType';
  return { status: 'shown', value: untouched, issue };
};
