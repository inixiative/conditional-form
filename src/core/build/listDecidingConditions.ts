import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';

/** The conditions that decide a question's answer: when it applies, when it is asked again, and what
 *  it offers. */
export const listDecidingConditions = ({
  conditions,
  reask,
  options = [],
}: ComposedQuestion): Condition[] => [
  conditions,
  reask,
  ...options.map((option) => option.conditions),
];
