import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import type { Question } from './types';

/** A form from questions you already have, in order. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] =>
  questions.map(composeQuestion);
