import type { ComposedQuestion } from '../shared/types';
import { validateKeys } from './validateKeys';
import { validateOrder } from './validateOrder';
import { validatePickedRows } from './validatePickedRows';
import { validateQuestion } from './validateQuestion';

/** Throws on a form that is wrong whoever fills it in. Call it when a form is saved. */
export const validateForm = (questions: readonly ComposedQuestion[]): void => {
  validateKeys(questions.map(({ key }) => key));
  questions.forEach(validateQuestion);
  validateOrder(questions);
  validatePickedRows(questions);
};
