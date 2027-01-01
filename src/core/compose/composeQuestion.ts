import { isNil, omitBy } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { composeOption } from './composeOption';
import type { Question } from './types';

/** Copies the fields it names and no others: a question can carry more than a form should. */
export const composeQuestion = (question: Question): ComposedQuestion => {
  const { id, formQuestionId, key, type, input, label, description, model, writeInFor } = question;
  const { conditions, required, reask } = question;
  return omitBy(
    {
      id,
      formQuestionId,
      key,
      type,
      input,
      label,
      description,
      model,
      writeInFor,
      conditions: conditions ?? true,
      required: required ?? false,
      default: question.default === '' ? undefined : question.default,
      reask: reask ?? false,
      options: question.options?.length ? question.options.map(composeOption) : undefined,
    },
    isNil,
  ) as ComposedQuestion;
};
