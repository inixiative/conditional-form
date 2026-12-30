import { type FieldMapSet, type LensModelEntry, parseEndpointKey } from '@inixiative/json-rules';

export type FoundModel = {
  /** `map:Model`. */
  name: string;
  mapName: string;
  modelName: string;
  fields: LensModelEntry['fields'];
};

export const findModel = (fieldMapSet: FieldMapSet, name: string): FoundModel => {
  const { mapName, modelName } = parseEndpointKey(name, '');
  const model = fieldMapSet.maps[mapName]?.models[modelName];
  if (!model) throw new Error(`${name} is not a model of the field maps; name it map:Model`);
  return { name, mapName, modelName, fields: model.fields };
};
