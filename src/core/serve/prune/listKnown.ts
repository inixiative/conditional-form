import { endpointKey, listFields } from '@inixiative/json-rules';
import { mapKeys, toMerged, uniq, zipObject } from 'es-toolkit';
import { isWithin } from '../../shared/isWithin';
import { listConditions } from '../../shared/listConditions';
import type { ComposedQuestion } from '../../shared/types';
import { answersToRecord } from './answersToRecord';
import type { PruneFormOptions } from './pruneForm';

/** What is known before anyone answers: the actor, the context, and null for whatever else the
 *  conditions read that no question asks for. */
export const listKnown = (
  questions: readonly ComposedQuestion[],
  { actor, context = {} }: PruneFormOptions,
): Record<string, unknown> => {
  const unasked = uniq(questions.flatMap(listConditions).flatMap(listFields)).filter(
    (path) => !questions.some(({ key }) => isWithin(path, key)),
  );
  // Longest first, so that null for `size` replaces `{ width: null }`.
  const paths = unasked.toSorted().reverse();
  const nulls = zipObject(
    paths,
    paths.map(() => null),
  );
  return toMerged(answersToRecord(nulls), {
    ...(actor && { [endpointKey({ fieldMap: 'actor', model: actor.model })]: actor.record }),
    ...mapKeys(context, (_, model) => endpointKey({ fieldMap: 'context', model })),
  });
};
