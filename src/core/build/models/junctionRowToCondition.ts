import type { Condition } from '@inixiative/json-rules';
import { combineConditions } from './combineConditions';
import { findModel } from './findModel';
import { findRelation } from './findRelation';
import { findRelationTo } from './findRelationTo';
import { listRelatedIds } from './listRelatedIds';
import { pickedCondition } from './pickedCondition';
import { readColumn } from './readColumn';
import type { AttachedModel, JunctionAxis, ModelSource, Row } from './types';

type JunctionRowToConditionOptions = {
  source: ModelSource;
  junction: NonNullable<AttachedModel['junction']>;
  row: Row;
};

/** "Everything this junction row points at is picked", and its own `conditions`. */
export const junctionRowToCondition = ({
  source,
  junction: { model: name, axes },
  row,
}: JunctionRowToConditionOptions): Condition => {
  const { fieldMapSet } = source;
  const junction = findModel(fieldMapSet, name);

  const pointsAt = (axis: JunctionAxis): { target: string; ids: unknown[] } | undefined => {
    if ('relation' in axis) {
      const ids = listRelatedIds({ source, model: name, row, relation: axis.relation });
      const { target } = findRelation(fieldMapSet, junction, axis.relation);
      return ids.length > 0 ? { target, ids } : undefined;
    }
    const modelName = readColumn(junction, row, axis.field) as string | null;
    if (modelName === null) return undefined;
    const target = `${junction.mapName}:${modelName}`;
    if ('id' in axis) return { target, ids: [readColumn(junction, row, axis.id)] };
    const columns = Object.hasOwn(axis.fkMap, modelName) ? axis.fkMap[modelName] : undefined;
    if (!columns)
      throw new Error(`${name}: the axis ${axis.field} has no columns for ${modelName}`);
    const relation = findRelationTo({ fieldMapSet, from: name, to: target, columns });
    return { target, ids: listRelatedIds({ source, model: name, row, relation }) };
  };

  const conditions = axes.flatMap((axis) => {
    const pointed = pointsAt(axis);
    if (!pointed) return [];
    if (pointed.ids.length === 0 || pointed.ids.includes(null))
      throw new Error(`a row of ${name} names ${pointed.target} without its id`);
    const key = axis.keys?.[findModel(fieldMapSet, pointed.target).modelName];
    return [pickedCondition({ source, ...pointed, key })];
  });
  if (conditions.length === 0) throw new Error(`a row of ${name} points at nothing`);
  return combineConditions([...conditions, row.conditions as Condition]) ?? true;
};
