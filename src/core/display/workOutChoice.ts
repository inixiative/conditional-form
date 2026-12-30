import { pickOf } from '../shared/pickOf';
import type { ValueType } from '../shared/valueTypes';
import type { DisplayedOption, WorkedOutQuestion } from './types';

/** A question with options, from what was picked. */
export const workOutChoice = (
  type: ValueType,
  options: readonly DisplayedOption[],
  entered: unknown,
): WorkedOutQuestion => {
  const picks = options.map(pickOf);
  if (picks.length === 0) return { status: 'hidden', value: undefined, options };
  if (type.endsWith('[]')) {
    const picked = new Set<unknown>(Array.isArray(entered) ? entered : []);
    return { status: 'shown', value: picks.filter((pick) => picked.has(pick)), options };
  }
  if (picks.length === 1) return { status: 'automatic', value: picks[0], options };
  return { status: 'shown', value: picks.find((pick) => pick === entered), options };
};
