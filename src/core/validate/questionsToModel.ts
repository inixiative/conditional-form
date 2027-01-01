import {
  endpointKey,
  type FieldMapEntry,
  type JoinedBridge,
  type LensFieldMap,
  listFields,
  pathSegments,
} from '@inixiative/json-rules';
import { answerOf } from '../shared/answerOf';
import { isList } from '../shared/isList';
import { isWithin } from '../shared/isWithin';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';
import type { ValueType } from '../shared/valueTypes';

type Relations = { [name: string]: { relations: Relations } };

/** What a lens over a form is made of, next to your own maps and bridges. */
export type FormModel = {
  /** The model `Form`, with the answers as its columns. */
  map: LensFieldMap;
  /** From the form to the rows of its answers, joined on their `id`. */
  bridges: JoinedBridge[];
  /** Turns on those rows, and the objects that answers are in. */
  relations: Relations;
};

const toColumn = ({ type, options }: ComposedQuestion): FieldMapEntry => {
  const item = type.replace('[]', '') as Exclude<ValueType, `${string}[]`>;
  // A list that is typed in is read by position too, as the start of a range is.
  if (isList(type) && !options)
    return { kind: 'scalar', type: 'Json', annotations: { jsonArray: { type: item } } };
  const values = options?.map((option) => String(answerOf(option)));
  return {
    kind: 'scalar',
    type: item,
    isList: isList(type),
    ...(item === 'String' && values && { values }),
  };
};

/** The form as a model that a lens can read. An answer that conditions read and this form doesn't ask
 *  for is a column too, of no known type. */
export const questionsToModel = (questions: readonly ComposedQuestion[]): FormModel => {
  const models: Record<string, { fields: Record<string, FieldMapEntry> }> = {
    Form: { fields: {} },
  };
  const relations: Relations = {};
  const bridges: JoinedBridge[] = [];

  for (const question of questions) {
    const objects = question.key.split('.');
    const name = objects.pop() as string;
    let model = 'Form';
    let shown = relations;
    for (const object of objects) {
      const type = `${model}.${object}`;
      models[model].fields[object] = { kind: 'object', type };
      models[type] ??= { fields: {} };
      shown[object] ??= { relations: {} };
      shown = shown[object].relations;
      model = type;
    }
    models[model].fields[name] = toColumn(question);
    if (!question.model) continue;
    const rows = { fieldMap: 'context', model: question.model };
    relations[endpointKey(rows)] = { relations: {} };
    bridges.push({
      endpoints: [
        { ...rows, on: 'id' },
        { fieldMap: 'form', model: 'Form', on: question.key },
      ],
      cardinality: 'oneToMany',
    });
  }

  for (const path of questions.flatMap(listConditions).flatMap(listFields)) {
    // `context.Account` is a mistake for `context:Account`, and no answer.
    if (/^(actor|context)(\.|\[|$)|:/.test(path)) continue;
    if (questions.some(({ key }) => isWithin(path, key))) continue;
    let model = 'Form';
    for (const name of pathSegments(path)) {
      models[model].fields[name] ??= { kind: 'scalar', type: 'Json' };
      const field = models[model].fields[name];
      if (field.kind !== 'object') break;
      model = field.type;
    }
  }
  return { map: { models }, bridges, relations };
};
