import { invariant, isNil, omitBy } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { composeOption } from './composeOption';
import type { Question } from './types';
import { validateDefault } from './validateDefault';
import { validateName } from './validateName';

/** Copies the fields it names and no others: a question can carry more than a form should. */
export const composeQuestion = (question: Question): ComposedQuestion => {
  const { key, type, input, label, description, conditions, required, reask, options } = question;
  invariant(label, `${key} has no label`);
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  if (!isNil(question.default)) validateDefault(key, type, question.default);
  const composed = {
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
  };
  return omitBy(composed, isNil) as ComposedQuestion;
};
