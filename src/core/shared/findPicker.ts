import { type Condition, conditionShape, listFields } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { readsPicked } from './readsPicked';

/** The question whose picked row a single test reads, if it reads one. */
export const findPicker = (
  test: Condition,
  questions: readonly ComposedQuestion[],
): ComposedQuestion | undefined => {
  if (['all', 'any', 'if'].includes(conditionShape(test) ?? '')) return undefined;
  const paths = listFields(test);
  return questions.find((question) => paths.some((path) => readsPicked(path, question)));
};
