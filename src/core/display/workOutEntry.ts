import { isAnswer } from '../shared/isAnswer';
import type { ComposedQuestion } from '../shared/types';
import type { WorkedOutQuestion } from './types';

const isBlank = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/** A question without options, from what was entered. */
export const workOutEntry = (question: ComposedQuestion, entered: unknown): WorkedOutQuestion => {
  const { type, input } = question;
  const isRange = input === 'range';
  const untouched = type === 'Boolean' ? false : undefined;
  const isEmptyRange = isRange && Array.isArray(entered) && entered.every(isBlank);
  if (isBlank(entered) || isEmptyRange) return { status: 'shown', value: untouched };

  const value =
    !isRange && Array.isArray(entered) ? entered.filter((each) => !isBlank(each)) : entered;
  if (isAnswer(question, value)) return { status: 'shown', value };
  return { status: 'shown', value: untouched, issue: isRange ? 'invalidRange' : 'invalidType' };
};
