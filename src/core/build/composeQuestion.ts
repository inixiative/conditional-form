import { invariant, isNil, omitBy } from 'es-toolkit';
import { isAnswer } from '../shared/isAnswer';
import type { ComposedQuestion } from '../shared/types';
import { composeOption } from './composeOption';
import type { Question } from './types';
import { validateName } from './validateName';

/** Copies the fields it names and no others: a question can carry more than a form should. */
export const composeQuestion = (question: Question): ComposedQuestion => {
  const {
    id,
    formQuestionId,
    key,
    type,
    input,
    label,
    description,
    conditions,
    required,
    reask,
    options,
  } = question;
  invariant(label, `${key} has no label`);
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  invariant(
    isNil(question.default) || isAnswer(question, question.default),
    `the default of ${key}, ${JSON.stringify(question.default)}, is not a ${type}`,
  );
  return omitBy(
    {
      id,
      formQuestionId,
      key,
      type,
      input,
      label,
      description,
      conditions: conditions ?? true,
      required: required ?? false,
      default: question.default,
      reask: reask ?? false,
      options: options?.length ? options.map(composeOption) : undefined,
    },
    isNil,
  ) as ComposedQuestion;
};
