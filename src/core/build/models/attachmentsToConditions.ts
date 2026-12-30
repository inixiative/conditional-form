import type { Condition } from '@inixiative/json-rules';
import { combineConditions } from './combineConditions';
import { findRelationTo } from './findRelationTo';
import { junctionRowToCondition } from './junctionRowToCondition';
import { listRelatedIds } from './listRelatedIds';
import { rowsOf } from './rowsOf';
import type { AttachedModel, ModelSource, Row } from './types';

/** For each row of a model that is attached to something, "any of its attachments holds". `false`
 *  when it is only attached to what the form doesn't offer. */
export const attachmentsToConditions = (
  source: ModelSource,
  { model, formJunction, junction }: AttachedModel,
): Map<unknown, Condition> => {
  const attachments = new Map<unknown, Condition[]>();
  const attachRows = (junctionModel: string, toCondition: (row: Row) => Condition) => {
    const { fieldMapSet, data } = source;
    const relation = findRelationTo({ fieldMapSet, from: junctionModel, to: model });
    for (const row of rowsOf(data, junctionModel)) {
      const [id] = listRelatedIds({ source, model: junctionModel, row, relation });
      attachments.set(id, [...(attachments.get(id) ?? []), toCondition(row)]);
    }
  };
  if (formJunction)
    attachRows(formJunction, (row) => combineConditions([row.conditions as Condition]) ?? true);
  if (junction)
    attachRows(junction.model, (row) => junctionRowToCondition({ source, junction, row }));

  return new Map(
    [...attachments].map(([id, conditions]) => {
      if (conditions.includes(true)) return [id, true];
      const possible = conditions.filter((condition) => condition !== false);
      if (possible.length === 0) return [id, false];
      return [id, possible.length > 1 ? { any: possible } : (possible[0] as Condition)];
    }),
  );
};
