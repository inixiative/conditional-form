import { andCondition } from '@inixiative/json-rules';
import { isNil, omitBy } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { composeOption } from './composeOption';
import type { FormQuestion } from './types';

/** Copies the fields it names and no others: a stored row can carry more than a form should. */
export const composeQuestion = (asked: FormQuestion): ComposedQuestion => {
  const { question } = asked;
  const { key, type, input, label } = question;
  const chosen = asked.options?.length
    ? asked.options
    : question.options?.map((option) => ({ option }));
  const composed = {
    key,
    type,
    input,
    label,
    description: asked.description ?? question.description,
    showWhen: andCondition([question.showWhen ?? true, asked.showWhen ?? true]),
    requiredWhen: asked.requiredWhen ?? false,
    options: chosen?.length ? chosen.map(composeOption) : undefined,
  };
  return omitBy(composed, isNil) as ComposedQuestion;
};
