import type { Condition } from '@inixiative/json-rules';
import { attachmentsToConditions } from './attachmentsToConditions';
import { combineConditions } from './combineConditions';
import { findModel } from './findModel';
import { idFieldOf } from './idFieldOf';
import { readColumn } from './readColumn';
import { rowsOf } from './rowsOf';
import type { AttachedModel, ModelSource, Row, UnreachableRow } from './types';

type AttachedRow = { id: unknown; row: Row; showWhen?: Condition };

/** The rows of a model with when each shows: what it is attached to, and its own `conditions`. */
export const attachedRowsToConditions = (
  source: ModelSource,
  attached: AttachedModel,
): { rows: AttachedRow[]; unreachable: UnreachableRow[] } => {
  const model = findModel(source.fieldMapSet, attached.model);
  const idField = idFieldOf(model);
  const isAttachable = Boolean(attached.formJunction ?? attached.junction);
  const conditions = attachmentsToConditions(source, attached);
  const unreachable: UnreachableRow[] = [];

  const rows = rowsOf(source.data, attached.model).map((row): AttachedRow => {
    const id = readColumn(model, row, idField);
    const attachedTo =
      isAttachable && row.isAlwaysShown !== true
        ? (conditions.get(String(id)) ?? false)
        : undefined;
    if (attachedTo === false) {
      const reason = conditions.has(String(id))
        ? 'what it is attached to is not in the form'
        : 'it is attached to nothing';
      unreachable.push({ model: attached.model, id, reason });
    }
    const showWhen = combineConditions([attachedTo, row.conditions as Condition]);
    return { id, row, ...(showWhen !== undefined && { showWhen }) };
  });
  return { rows, unreachable };
};
