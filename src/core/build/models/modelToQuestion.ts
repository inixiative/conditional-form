import type { Condition } from '@inixiative/json-rules';
import type { FormQuestion, QuestionOption } from '../../shared/types';
import { combineConditions } from './combineConditions';
import { findModel } from './findModel';
import { findRelation } from './findRelation';
import { idFieldOf } from './idFieldOf';
import { listRelatedIds } from './listRelatedIds';
import { pickedCondition } from './pickedCondition';
import { readColumn } from './readColumn';
import { rowsOf } from './rowsOf';
import type { ModelQuestion, ModelSource, RelationTarget, Row, UnreachableRow } from './types';

/** A question whose options are the rows of a model. */
export const modelToQuestion = (
  source: ModelSource,
  { model: name, optionLabel = 'name', dependsOn = [], ...question }: ModelQuestion,
): { question: FormQuestion; unreachable: UnreachableRow[] } => {
  const { fieldMapSet, data } = source;
  const model = findModel(fieldMapSet, name);
  const idField = idFieldOf(model);
  const unreachable: UnreachableRow[] = [];

  const relatedIsPicked = (row: Row, dependency: RelationTarget): Condition => {
    const { relation, key } =
      typeof dependency === 'string' ? { relation: dependency, key: undefined } : dependency;
    const { target } = findRelation(fieldMapSet, model, relation);
    const ids = listRelatedIds({ source, model: name, row, relation });
    return pickedCondition({ source, target, ids, key });
  };

  const options = rowsOf(data, name).map((row): QuestionOption => {
    const id = readColumn(model, row, idField);
    const related = combineConditions(
      dependsOn.map((dependency) => {
        if (typeof dependency === 'string' || 'relation' in dependency)
          return relatedIsPicked(row, dependency);
        const possible = dependency.any
          .map((each) => relatedIsPicked(row, each))
          .filter((condition) => condition !== false);
        return possible.length > 0 ? { any: possible } : false;
      }),
    );
    if (related === false)
      unreachable.push({ model: name, id, reason: 'what it depends on is not in the form' });
    const showWhen = combineConditions([related, row.conditions as Condition]);
    return {
      value: id as QuestionOption['value'],
      label: String(readColumn(model, row, optionLabel)),
      ...(showWhen !== undefined && { showWhen }),
    };
  });
  return { question: { ...question, options }, unreachable };
};
