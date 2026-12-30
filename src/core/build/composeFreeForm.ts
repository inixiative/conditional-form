import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import { findKeyProblem } from './findKeyProblem';
import type { Question } from './types';

/** A form from questions you already have, in order. Throws when two would answer in the same place. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] => {
  const problem = findKeyProblem(questions.map(({ key }) => key));
  if (problem) throw new Error(problem);
  return questions.map(composeQuestion);
};
