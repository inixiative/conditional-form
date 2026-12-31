import { endpointKey, type FieldMapSet, recordWithBridgeData } from '@inixiative/json-rules';
import type { BuildFormOptions } from './buildForm';

/** What conditions read beside the answers, `actor:User` and `context:Account`, over bridges that
 *  are always on: each row is given, not found by a key. */
export const rowWithActorAndContext = ({
  actor,
  context = {},
}: Pick<BuildFormOptions, 'actor' | 'context'>): Record<string, unknown> => {
  const given = [
    ...(actor ? [{ fieldMap: 'actor', model: actor.model, row: actor.record }] : []),
    ...Object.entries(context).map(([model, row]) => ({ fieldMap: 'context', model, row })),
  ];
  const set: FieldMapSet = {
    maps: { form: { models: {} }, actor: { models: {} }, context: { models: {} } },
    bridges: given.map(({ fieldMap, model }) => ({
      endpoints: [{ fieldMap: 'form' }, { fieldMap, model }],
      cardinality: 'oneToOne',
    })),
  };
  const rows: Record<string, Record<string, unknown>[]> = {};
  for (const { row, ...endpoint } of given) rows[endpointKey(endpoint)] = [row];
  return recordWithBridgeData(set, 'form:Form', {}, rows);
};
