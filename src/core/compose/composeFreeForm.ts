import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import { composeWriteIn } from './composeWriteIn';
import type { Question } from './types';

/** A form from questions you already have, in order. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] => {
  const composed = questions.map(composeQuestion);
  return composed.map((question) => composeWriteIn(question, composed));
};
