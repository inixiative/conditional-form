import type { FieldMapSet } from '@inixiative/json-rules';
import { findModel } from './findModel';
import { findRelation } from './findRelation';

type FindRelationToOptions = {
  fieldMapSet: FieldMapSet;
  from: string;
  to: string;
  /** The columns the relation must be on. */
  columns?: readonly string[];
};

/** The name of the one relation from a model to another that is held on its own columns. */
export const findRelationTo = ({
  fieldMapSet,
  from,
  to,
  columns,
}: FindRelationToOptions): string => {
  const model = findModel(fieldMapSet, from);
  const names = Object.keys(model.fields).filter((name) => {
    if (model.fields[name]?.kind !== 'object') return false;
    const { target, fromFields } = findRelation(fieldMapSet, model, name);
    if (target !== to || fromFields.length === 0) return false;
    return !columns || [...fromFields].sort().join() === [...columns].sort().join();
  });
  const [name] = names;
  if (name !== undefined && names.length === 1) return name;
  const on = columns ? ` on ${columns.join(', ')}` : '';
  throw new Error(`${from} has ${names.length || 'no'} relations to ${to}${on}; it needs one`);
};
