import type { ComposedQuestion } from '../shared/types';
import { addWriteIn } from './addWriteIn';
import { composeQuestion } from './composeQuestion';
import type { Question } from './types';
import { validateKeys } from './validateKeys';

/** A form from questions you already have, in order. Throws when two would answer in the same place. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] => {
  const asked = questions.flatMap(addWriteIn);
  validateKeys(asked.map(({ key }) => key));
  return asked.map(composeQuestion);
};
