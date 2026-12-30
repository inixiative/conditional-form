import { type Condition, orCondition } from '@inixiative/json-rules';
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
): Map<string, Condition> => {
  const attachments = new Map<string, Condition[]>();
  const attachRows = (junctionModel: string, toCondition: (row: Row) => Condition) => {
    const { fieldMapSet, data } = source;
    const relation = findRelationTo({ fieldMapSet, from: junctionModel, to: model });
    for (const row of rowsOf(data, junctionModel)) {
      const id = String(listRelatedIds({ source, model: junctionModel, row, relation })[0]);
      attachments.set(id, [...(attachments.get(id) ?? []), toCondition(row)]);
    }
  };
  if (formJunction)
    attachRows(formJunction, (row) => combineConditions([row.conditions as Condition]) ?? true);
  if (junction)
    attachRows(junction.model, (row) => junctionRowToCondition({ source, junction, row }));

  return new Map([...attachments].map(([id, conditions]) => [id, orCondition(conditions)]));
};
