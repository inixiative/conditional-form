import type { ComposedQuestion } from '../../shared/types';
import { composeQuestion } from './composeQuestion';
import { composeWriteIn } from './composeWriteIn';
import type { Question } from './types';

/** A form from questions you already have, in order. */
export const composeFreeForm = (questions: readonly Question[]): ComposedQuestion[] =>
  questions.flatMap((question) => [composeQuestion(question), ...composeWriteIn(question)]);
