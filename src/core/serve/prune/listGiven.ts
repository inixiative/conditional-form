import { endpointKey } from '@inixiative/json-rules';
import { mapKeys } from 'es-toolkit';
import type { PruneFormOptions } from './pruneForm';

/** The actor and the context, by the names conditions read them by. */
export const listGiven = ({ actor, context = {} }: PruneFormOptions): Record<string, unknown> => ({
  ...(actor && { [endpointKey({ fieldMap: 'actor', model: actor.model })]: actor.record }),
  ...mapKeys(context, (_, model) => endpointKey({ fieldMap: 'context', model })),
});
