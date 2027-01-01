import type { ComposedQuestion } from '../shared/types';
import { validateKeys } from './validateKeys';
import { validateOrder } from './validateOrder';
import { validateQuestion } from './validateQuestion';
import { validateQuestionModels } from './validateQuestionModels';

/** Throws on a form that is wrong whoever fills it in. Call it when a form is saved. */
export const validateForm = (questions: readonly ComposedQuestion[]): void => {
  validateKeys(questions.map(({ key }) => key));
  questions.forEach(validateQuestion);
  validateOrder(questions);
  validateQuestionModels(questions);
};
