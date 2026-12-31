import type { ComposedQuestion } from '../shared/types';
import { resolveInputAnswer } from './resolveInputAnswer';
import { resolveOptionAnswer } from './resolveOptionAnswer';
import type { DisplayedOption, ResolvedAnswer } from './types';

/** The answer that the draft of a question comes to, with the options offered now. */
export const resolveAnswer = (
  question: ComposedQuestion,
  options: readonly DisplayedOption[] | undefined,
  draft: unknown,
): ResolvedAnswer =>
  options ? resolveOptionAnswer(question, options, draft) : resolveInputAnswer(question, draft);
