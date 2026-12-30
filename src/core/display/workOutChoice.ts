import type { ChoiceQuestion } from '../shared/types';
import type { Holds, OfferedOption, WorkedOutQuestion } from './types';

export const workOutChoice = (
  question: ChoiceQuestion,
  entered: unknown,
  holds: Holds,
): WorkedOutQuestion => {
  const options = question.options
    .filter(({ showWhen }) => holds(showWhen))
    .map(({ showWhen: _, ...option }): OfferedOption => option);
  const [only] = options;
  if (!only) return { status: 'hidden', value: undefined, options };

  const optionIds = options.map(({ optionId }) => optionId);
  if (question.kind === 'multiChoice') {
    const picked = new Set(Array.isArray(entered) ? entered : []);
    return { status: 'shown', value: optionIds.filter((id) => picked.has(id)), options };
  }
  if (options.length === 1) return { status: 'automatic', value: only.optionId, options };
  return { status: 'shown', value: optionIds.find((id) => id === entered), options };
};
