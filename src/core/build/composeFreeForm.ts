import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import { composeWriteIn } from './composeWriteIn';
import type { Question } from './types';
import { validateKeys } from './validateKeys';

/** A form from questions you already have, in order. Throws when two would answer in the same place. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] => {
  const composed = questions.flatMap((question) => [
    composeQuestion(question),
    ...composeWriteIn(question),
  ]);
  validateKeys(composed.map(({ key }) => key));
  return composed;
};
