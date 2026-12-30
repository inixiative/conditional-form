import { endpointKey, type FieldMapSet, isJoinedBridge } from '@inixiative/json-rules';
import type { FoundModel } from './findModel';

export type FoundRelation = {
  /** The model it leads to, by `map:Model`. */
  target: string;
  /** The columns here, and those they match there. Empty when the key is on the other side. */
  fromFields: readonly string[];
  toFields: readonly string[];
};

export const findRelation = (
  fieldMapSet: FieldMapSet,
  model: FoundModel,
  relation: string,
): FoundRelation => {
  const field = Object.hasOwn(model.fields, relation) ? model.fields[relation] : undefined;
  if (field?.kind === 'object')
    return {
      target: `${model.mapName}:${field.type}`,
      fromFields: field.fromFields ?? [],
      toFields: field.toFields ?? [],
    };
  for (const bridge of (fieldMapSet.bridges ?? []).filter(isJoinedBridge)) {
    const names = bridge.endpoints.map((endpoint) => endpointKey(endpoint));
    const near = names.indexOf(model.name);
    if (near < 0 || names[1 - near] !== relation) continue;
    const [from, to] = [bridge.endpoints[near], bridge.endpoints[1 - near]];
    return { target: relation, fromFields: [from?.on as string], toFields: [to?.on as string] };
  }
  throw new Error(`${model.name}.${relation} is not a relation`);
};
