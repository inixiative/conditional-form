import type { Condition } from '@inixiative/json-rules';
import { isListType } from '../../shared/typeTraits';
import { findModel } from './findModel';
import { idFieldOf } from './idFieldOf';
import { rowsOf } from './rowsOf';
import type { ModelSource } from './types';

type PickedConditionOptions = {
  source: ModelSource;
  /** The model the ids are of, by `map:Model`. */
  target: string;
  ids: readonly unknown[];
  /** The question to read, where several ask for the model. */
  key?: string;
};

/** "One of these rows is picked", read from the question that asks for their model. `false` when the
 *  form offers none of them. */
export const pickedCondition = ({
  source: { fieldMapSet, models, data },
  target,
  ids,
  key,
}: PickedConditionOptions): Condition => {
  const asking = models.filter((each) => each.model === target && (!key || each.key === key));
  const [question] = asking;
  if (!question) throw new Error(`no question${key ? ` ${key}` : ''} asks for ${target}`);
  if (asking.length > 1)
    throw new Error(
      `${asking.map((each) => each.key).join(' and ')} both ask for ${target}; name the key to read`,
    );

  const idField = idFieldOf(findModel(fieldMapSet, target));
  const wanted = new Set(ids.map(String));
  const values = rowsOf(data, target)
    .map((row) => row[idField])
    .filter((id) => wanted.has(String(id)));
  if (values.length === 0) return false;
  if (!isListType(question.type))
    return { field: question.key, operator: 'in', value: values } as Condition;
  return {
    field: question.key,
    arrayOperator: 'any',
    condition: { field: '$', operator: 'in', value: values },
  } as Condition;
};
