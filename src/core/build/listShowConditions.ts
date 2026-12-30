import type { Condition } from '@inixiative/json-rules';
import { isNotNil } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';

/** The conditions that decide a question's answer: its own, and its options'. */
export const listShowConditions = ({ showWhen, options = [] }: ComposedQuestion): Condition[] =>
  [showWhen, ...options.map((option) => option.showWhen)].filter(isNotNil);
