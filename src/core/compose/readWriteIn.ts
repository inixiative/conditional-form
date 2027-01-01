import { invariant } from 'es-toolkit';
import { isOptionValue } from '../shared/isOptionValue';
import type { Question } from './types';

/** Names the option of a stored write-in, which can hold just the option's `id`: an option belongs to
 *  one question. */
export const readWriteIn = (question: Question, questions: readonly Question[]): Question => {
  const { key, writeInFor } = question;
  if (!isOptionValue(writeInFor)) return question;
  const source = questions.find(({ options }) =>
    options?.some((option) => !isOptionValue(option) && option.id === writeInFor),
  );
  invariant(source, `${key} is the write-in for option ${writeInFor}, which is not on this form`);
  return { ...question, writeInFor: { question: source.key, option: writeInFor } };
};
