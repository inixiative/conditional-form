import { isOfType } from '../shared/isOfType';
import type { AnswerValue, FormQuestion } from '../shared/types';
import { isListType, isRangeType, singleTypeOf } from '../shared/typeTraits';
import { isBlank } from './isBlank';
import { isRange } from './isRange';
import type { WorkedOutQuestion } from './types';

/** A question without options, from what was entered. */
export const workOutEntry = ({ type }: FormQuestion, entered: unknown): WorkedOutQuestion => {
  const single = singleTypeOf(type);
  const untouched = type === 'Boolean' ? false : undefined;
  const shown = (value: AnswerValue | undefined): WorkedOutQuestion => ({ status: 'shown', value });
  if (isBlank(entered)) return shown(untouched);

  if (isRangeType(type)) {
    if (Array.isArray(entered) && entered.every(isBlank)) return shown(undefined);
    if (!isRange(single, entered)) return { ...shown(undefined), problem: 'invalidRange' };
    return shown(entered as AnswerValue);
  }
  if (isListType(type)) {
    const values = Array.isArray(entered) ? entered.filter((value) => !isBlank(value)) : [entered];
    if (!Array.isArray(entered) || !values.every((value) => isOfType(single, value)))
      return { ...shown(undefined), problem: 'invalidType' };
    return shown(values);
  }
  if (!isOfType(single, entered)) return { ...shown(untouched), problem: 'invalidType' };
  return shown(entered as AnswerValue);
};
