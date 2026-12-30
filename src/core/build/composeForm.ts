import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import { findKeyProblem } from './findKeyProblem';
import type { Form } from './types';

/** Puts each question together with what this form says about it. Throws when two questions would
 *  answer in the same place. */
export const composeForm = ({ id, questions }: Form): ComposedQuestion[] => {
  const problem = findKeyProblem(questions.map(({ question }) => question.key));
  if (problem) throw new Error(`Form ${id}: ${problem}`);
  return questions.map(composeQuestion);
};
