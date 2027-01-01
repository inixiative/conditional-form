import type { LensNarrowing } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { validateInLens } from './validateInLens';
import { validateKeys } from './validateKeys';
import { validateOrder } from './validateOrder';
import { validateQuestion } from './validateQuestion';
import { validateQuestionModels } from './validateQuestionModels';

/** Throws on a form that is wrong whoever fills it in. Call it when a form is saved, with your
 *  lens over a form, so that a condition that can't work is refused too. */
export const validateForm = (
  questions: readonly ComposedQuestion[],
  formLens?: (questions: readonly ComposedQuestion[]) => LensNarrowing,
): void => {
  validateKeys(questions.map(({ key }) => key));
  questions.forEach(validateQuestion);
  validateOrder(questions);
  validateQuestionModels(questions);
  if (formLens) validateInLens(questions, formLens(questions));
};
