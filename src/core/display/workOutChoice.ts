import type { QuestionOption, ValueType } from '../shared/types';
import { isListType } from '../shared/typeTraits';
import type { Holds, OfferedOption, WorkedOutQuestion } from './types';

type WorkOutChoiceOptions = {
  type: ValueType;
  options: readonly QuestionOption[];
  entered: unknown;
  holds: Holds;
};

/** A question with options, from what was picked. */
export const workOutChoice = ({
  type,
  options: possible,
  entered,
  holds,
}: WorkOutChoiceOptions): WorkedOutQuestion => {
  const options = possible
    .filter(({ showWhen }) => holds(showWhen))
    .map(({ showWhen: _, ...option }): OfferedOption => option);
  const [only] = options;
  if (!only) return { status: 'hidden', value: undefined, options };

  const values = options.map(({ value }) => value);
  if (isListType(type)) {
    const picked = new Set<unknown>(Array.isArray(entered) ? entered : []);
    const value = values.filter((each) => picked.has(each)) as string[] | number[];
    return { status: 'shown', value, options };
  }
  if (options.length === 1) return { status: 'automatic', value: only.value, options };
  return { status: 'shown', value: values.find((value) => value === entered), options };
};
