import { invariant } from 'es-toolkit';
import { isAnswer } from '../../shared/isAnswer';
import { isOptionValue } from '../../shared/isOptionValue';
import { pickOf } from '../../shared/pickOf';
import type { ComposedQuestion } from '../../shared/types';
import type { ValueType } from '../../shared/valueTypes';
import { validateName } from './validateName';

/** What can be wrong with a question by itself. */
export const validateQuestion = (question: ComposedQuestion): void => {
  const { key, type, input, label, options = [] } = question;
  invariant(label, `${key} has no label`);
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  const itemType = type.replace('[]', '') as ValueType;
  for (const option of options) {
    const pick = pickOf(option);
    invariant(
      isOptionValue(pick),
      `the option ${option.label} of ${key} needs an id, or text or a number as its value`,
    );
    invariant(
      isAnswer({ type: itemType, input }, pick),
      `picking ${option.label} answers ${key} with ${JSON.stringify(pick)}, which is not a ${itemType}`,
    );
  }
  invariant(
    question.default === undefined || isAnswer(question, question.default),
    `the default of ${key}, ${JSON.stringify(question.default)}, is not a ${type}`,
  );
};
