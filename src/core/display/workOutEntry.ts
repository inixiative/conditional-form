import { isOfType } from '../shared/isOfType';
import type { AnswerValue, ValueType } from '../shared/types';
import { isListType, isRangeType } from '../shared/typeTraits';
import type { WorkedOutQuestion } from './types';

const isBlank = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

/** A question without options, from what was entered. */
export const workOutEntry = (type: ValueType, entered: unknown): WorkedOutQuestion => {
  const untouched = type === 'Boolean' ? false : undefined;
  const isEmptyRange = isRangeType(type) && Array.isArray(entered) && entered.every(isBlank);
  if (isBlank(entered) || isEmptyRange) return { status: 'shown', value: untouched };

  const value =
    isListType(type) && Array.isArray(entered) ? entered.filter((each) => !isBlank(each)) : entered;
  if (isOfType(type, value)) return { status: 'shown', value: value as AnswerValue };
  const issue = isRangeType(type) ? 'invalidRange' : 'invalidType';
  return { status: 'shown', value: untouched, issue };
};
