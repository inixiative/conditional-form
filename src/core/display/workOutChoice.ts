import { pickOf } from '../shared/pickOf';
import type { ComposedOption, ValueType } from '../shared/types';
import { isListType } from '../shared/typeTraits';
import type { Holds, OfferedOption, WorkedOutQuestion } from './types';

type WorkOutChoiceOptions = {
  type: ValueType;
  options: readonly ComposedOption[];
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
  const picks = options.map(pickOf);
  if (picks.length === 0) return { status: 'hidden', value: undefined, options };
  if (isListType(type)) {
    const picked = new Set<unknown>(Array.isArray(entered) ? entered : []);
    const value = picks.filter((pick) => picked.has(pick)) as string[] | number[];
    return { status: 'shown', value, options };
  }
  if (picks.length === 1) return { status: 'automatic', value: picks[0], options };
  return { status: 'shown', value: picks.find((pick) => pick === entered), options };
};
