import { answerOf } from '../shared/answerOf';
import { isList } from '../shared/isList';
import type { ComposedQuestion } from '../shared/types';
import type { DisplayedOption, ResolvedAnswer } from './types';

/** The answer to a question with options: what was entered, of those offered now, or the only one. */
export const resolveOptionAnswer = (
  { type }: ComposedQuestion,
  options: readonly DisplayedOption[],
  draft: unknown,
): ResolvedAnswer => {
  const answers = options.map(answerOf);
  if (answers.length === 0) return { status: 'hidden', value: undefined, options };
  if (isList(type)) {
    const entered = new Set<unknown>(Array.isArray(draft) ? draft : []);
    return { status: 'shown', value: answers.filter((answer) => entered.has(answer)), options };
  }
  if (answers.length === 1) return { status: 'automatic', value: answers[0], options };
  return { status: 'shown', value: answers.find((answer) => answer === draft), options };
};
