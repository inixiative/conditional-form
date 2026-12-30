import { isNil, omitBy } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { composeOption } from './composeOption';
import type { Question } from './types';
import { validateName } from './validateName';

/** Copies the fields it names and no others: a question can carry more than a form should. */
export const composeQuestion = (question: Question): ComposedQuestion => {
  const { key, type, input, label, description, conditions, requiredWhen, options } = question;
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  const composed = {
    key,
    type,
    input,
    label,
    description,
    conditions: conditions ?? true,
    requiredWhen: requiredWhen ?? false,
    options: options?.length ? options.map(composeOption) : undefined,
  };
  return omitBy(composed, isNil) as ComposedQuestion;
};
