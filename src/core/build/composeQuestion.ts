import { invariant, isNil, omitBy } from 'es-toolkit';
import { isAnswer } from '../shared/isAnswer';
import { pickOf } from '../shared/pickOf';
import type { ComposedQuestion } from '../shared/types';
import type { ValueType } from '../shared/valueTypes';
import { composeOption } from './composeOption';
import type { Question } from './types';
import { validateName } from './validateName';

/** Copies the fields it names and no others: a question can carry more than a form should. */
export const composeQuestion = (question: Question): ComposedQuestion => {
  const { id, formQuestionId, key, type, input, label, description, conditions, required, reask } =
    question;
  invariant(label, `${key} has no label`);
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  const options = question.options?.map(composeOption);
  const itemType = type.replace('[]', '') as ValueType;
  for (const option of options ?? [])
    invariant(
      isAnswer({ type: itemType, input }, pickOf(option)),
      `picking ${option.label} answers ${key} with ${JSON.stringify(pickOf(option))}, which is not a ${itemType}`,
    );
  const isEmpty = isNil(question.default) || question.default === '';
  invariant(
    isEmpty || isAnswer(question, question.default),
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
      default: isEmpty ? undefined : question.default,
      reask: reask ?? false,
      options: options?.length ? options : undefined,
    },
    isNil,
  ) as ComposedQuestion;
};
