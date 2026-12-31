import { endpointKey, listFields, preResolve } from '@inixiative/json-rules';
import { cloneDeep, mapKeys, uniq } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import { isWithin } from '../../shared/isWithin';
import { listConditions } from '../../shared/listConditions';
import type { ComposedQuestion } from '../../shared/types';
import type { PruneFormOptions } from './pruneForm';

/** What is known before anyone answers: the actor and the context, by the names conditions read them
 *  by, and null for whatever else is read that no question asks for. */
export const getKnown = (
  questions: readonly ComposedQuestion[],
  { actor, context = {} }: PruneFormOptions,
): Record<string, unknown> => {
  const known: Record<string, unknown> = cloneDeep({
    ...(actor && { [endpointKey({ fieldMap: 'actor', model: actor.model })]: actor.record }),
    ...mapKeys(context, (_, model) => endpointKey({ fieldMap: 'context', model })),
  });
  const isKnown = (path: string) =>
    typeof preResolve({ field: path, operator: 'exists' }, known) === 'boolean';
  // Shortest first, as null for `size` says that there is no `size.width` either.
  for (const path of uniq(questions.flatMap(listConditions).flatMap(listFields)).toSorted())
    if (!questions.some(({ key }) => isWithin(path, key)) && !isKnown(path))
      set(known, path.split('.'), null);
  return known;
};
