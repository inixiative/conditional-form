import { type Condition, endpointKey, listFields } from '@inixiative/json-rules';
import { invariant, mapKeys, toMerged, uniq, zipObject } from 'es-toolkit';
import { answersToRecord } from '../shared/answersToRecord';
import type { BuildFormOptions } from './buildForm';

/** What is known before anyone answers: the actor, the context, and null for whatever else the
 *  conditions read that no question asks for. */
export const listKnown = (
  conditions: readonly Condition[],
  { questions, actor, context = {} }: BuildFormOptions,
): Record<string, unknown> => {
  const keys = questions.map(({ key }) => key);
  const unasked = uniq(conditions.flatMap(listFields)).filter((path) => {
    const inside = keys.find((key) => key.startsWith(`${path}.`));
    invariant(!inside, `a condition reads ${path}, which is no question; read ${inside}`);
    return !keys.some((key) => `${path}.`.startsWith(`${key}.`));
  });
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
