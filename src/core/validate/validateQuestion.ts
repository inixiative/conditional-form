import { invariant } from 'es-toolkit';
import { answerOf } from '../shared/answerOf';
import { isAnswer } from '../shared/isAnswer';
import { isOptionValue } from '../shared/isOptionValue';
import type { ComposedQuestion } from '../shared/types';
import type { ValueType } from '../shared/valueTypes';
import { validateName } from './validateName';

/** What can be wrong with a question by itself. */
export const validateQuestion = (question: ComposedQuestion): void => {
  const { key, type, input, label, options = [] } = question;
  invariant(label, `${key} has no label`);
  validateName(key, 'type', type);
  validateName(key, 'input', input);
  const itemType = type.replace('[]', '') as ValueType;
  for (const option of options) {
    const answer = answerOf(option);
    invariant(
      isOptionValue(answer),
      `the option ${option.label} of ${key} needs an id, or text or a number as its value`,
    );
    invariant(
      isAnswer({ type: itemType, input }, answer),
      `the option ${option.label} answers ${key} with ${JSON.stringify(answer)}, which is not a ${itemType}`,
    );
  }
  invariant(
    question.default === undefined || isAnswer(question, question.default),
    `the default of ${key}, ${JSON.stringify(question.default)}, is not a ${type}`,
  );
};
