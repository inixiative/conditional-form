import { answerOf } from '../shared/answerOf';
import { isList } from '../shared/isList';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, ResolvedAnswer } from './types';

/** The answer to a question with options: what was picked of those offered now, or the only one. */
export const resolveOptionAnswer = (
  { type }: ComposedQuestion,
  options: readonly DisplayedOption[],
  draft: unknown,
): ResolvedAnswer => {
  const picks = options.map(answerOf);
  if (picks.length === 0) return { status: 'hidden', value: undefined, options };
  if (isList(type)) {
    const picked = new Set<unknown>(Array.isArray(draft) ? draft : []);
    return { status: 'shown', value: picks.filter((pick) => picked.has(pick)), options };
  }
  if (picks.length === 1) return { status: 'automatic', value: picks[0], options };
  return { status: 'shown', value: picks.find((pick) => pick === draft), options };
};
