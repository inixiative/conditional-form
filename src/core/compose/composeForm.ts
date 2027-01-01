import { invariant } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { composeFreeForm } from './composeFreeForm';
import { formQuestionToQuestion } from './formQuestionToQuestion';
import { readRow } from './readRow';
import { readWriteIn } from './readWriteIn';
import { sortByPosition } from './sortByPosition';

/** A form as you store it, loaded with its form questions, their questions and the options of
 *  those. `conditionalForm.models` says what your columns are called. */
export const composeForm = (form: object): ComposedQuestion[] => {
  const { formQuestions } = readRow('form', form);
  invariant(Array.isArray(formQuestions), 'the form questions must be a list');
  const questions = sortByPosition(formQuestions.map(formQuestionToQuestion));
  return composeFreeForm(questions.map((question) => readWriteIn(question, questions)));
};
