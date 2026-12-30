import { findRelationTo } from './findRelationTo';
import { listRelatedIds } from './listRelatedIds';
import { rowsOf } from './rowsOf';
import type { AttachedModel, ModelSource, Row } from './types';

/** The form's junction row of each question attached to it, by question id and in their order. */
export const placeOnForm = (
  source: ModelSource,
  { model, formJunction }: AttachedModel,
): Map<string, Row> => {
  const placed = new Map<string, Row>();
  if (!formJunction) return placed;
  const { fieldMapSet, data } = source;
  const relation = findRelationTo({ fieldMapSet, from: formJunction, to: model });
  for (const row of rowsOf(data, formJunction)) {
    const id = String(listRelatedIds({ source, model: formJunction, row, relation })[0]);
    if (placed.has(id)) throw new Error(`${formJunction} puts ${model} ${id} on the form twice`);
    placed.set(id, row);
  }
  return placed;
};
