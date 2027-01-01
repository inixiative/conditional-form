import type { ComposedQuestion } from '../shared/types';
import { type ReadableModels, validateInLens } from './validateInLens';
import { validateKeys } from './validateKeys';
import { validateOrder } from './validateOrder';
import { validateQuestion } from './validateQuestion';
import { validateQuestionModels } from './validateQuestionModels';

/** Throws on a form that is wrong whoever fills it in. Call it when a form is saved, with the models
 *  that conditions can read, so that a misspelled name is refused too. */
export const validateForm = (
  questions: readonly ComposedQuestion[],
  readable?: ReadableModels,
): void => {
  validateKeys(questions.map(({ key }) => key));
  questions.forEach(validateQuestion);
  validateOrder(questions);
  validateQuestionModels(questions);
  if (readable) validateInLens(questions, readable);
};
