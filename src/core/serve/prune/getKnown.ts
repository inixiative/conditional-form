import { listFields, preResolve } from '@inixiative/json-rules';
import { cloneDeep, uniq } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import { isWithin } from '../../shared/isWithin';
import { listConditions } from '../../shared/listConditions';
import type { ComposedQuestion } from '../../shared/types';

/** What is known before anyone answers: what was given, and null for whatever else the
 *  conditions read that no question asks for. */
export const getKnown = (
  questions: readonly ComposedQuestion[],
  given: Readonly<Record<string, unknown>>,
): Record<string, unknown> => {
  const known = cloneDeep(given);
  const isKnown = (path: string) =>
    typeof preResolve({ field: path, operator: 'exists' }, known) === 'boolean';
  // Shortest first, as null for `size` says that there is no `size.width` either.
  for (const path of uniq(questions.flatMap(listConditions).flatMap(listFields)).toSorted())
    if (!questions.some(({ key }) => isWithin(path, key)) && !isKnown(path))
      set(known, path.split('.'), null);
  return known;
};
