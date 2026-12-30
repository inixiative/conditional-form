import { castArray } from 'es-toolkit/compat';
import { findModel } from './findModel';
import { findRelation } from './findRelation';
import { idFieldOf } from './idFieldOf';
import { readColumn } from './readColumn';
import { rowsOf } from './rowsOf';
import type { ModelSource, Row } from './types';

type ListRelatedIdsOptions = { source: ModelSource; model: string; row: Row; relation: string };

/** The ids of the rows one row is related to. */
export const listRelatedIds = ({
  source: { fieldMapSet, data },
  model: name,
  row,
  relation,
}: ListRelatedIdsOptions): unknown[] => {
  const model = findModel(fieldMapSet, name);
  const { target, fromFields, toFields } = findRelation(fieldMapSet, model, relation);
  const targetModel = findModel(fieldMapSet, target);
  const idField = idFieldOf(targetModel);
  const idsOf = (rows: readonly Row[]) =>
    rows.map((each) => readColumn(targetModel, each, idField));

  if (fromFields.length === 0) {
    const related = readColumn(model, row, relation);
    return idsOf(related === null ? [] : castArray<Row>(related as Row | Row[]));
  }
  const values = fromFields.map((column) => readColumn(model, row, column));
  if (values.some((value) => value === null)) return [];
  if (toFields.length === 1 && toFields[0] === idField) return values;
  return idsOf(
    rowsOf(data, target).filter((each) =>
      toFields.every((column, index) => String(each[column]) === String(values[index])),
    ),
  );
};
