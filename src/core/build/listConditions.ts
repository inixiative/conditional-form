import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { listDecidingConditions } from './listDecidingConditions';

/** Every condition on a question. */
export const listConditions = (question: ComposedQuestion): Condition[] => [
  ...listDecidingConditions(question),
  question.required,
  question.reask,
];
