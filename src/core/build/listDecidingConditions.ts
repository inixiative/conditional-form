import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';

/** The conditions that decide a question's answer: when it applies, and what it offers. */
export const listDecidingConditions = ({
  conditions,
  options = [],
}: ComposedQuestion): Condition[] => [conditions, ...options.map((option) => option.conditions)];
