import { endpointKey, listFields } from '@inixiative/json-rules';
import { mapKeys, toMerged, uniq, zipObject } from 'es-toolkit';
import { answersToRecord } from '../../shared/answersToRecord';
import type { ComposedQuestion } from '../../shared/types';
import { isWithin } from '../isWithin';
import { listConditions } from '../listConditions';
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
