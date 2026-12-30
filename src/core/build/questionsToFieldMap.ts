import type { LensFieldMap } from '@inixiative/json-rules';
import { pickOf } from '../shared/pickOf';
import type { FormQuestion } from '../shared/types';
import { isListType, isRangeType, singleTypeOf } from '../shared/typeTraits';
import { addOtherQuestions } from './addOtherQuestions';

type Fields = Record<string, LensFieldMap['models'][string]['fields'][string]>;

const questionToField = ({ type, options }: FormQuestion): Fields[string] => {
  if (isRangeType(type)) return { kind: 'scalar', type: 'Json' };
  const single = singleTypeOf(type);
  return {
    kind: 'scalar',
    type: single === 'Date' ? 'DateTime' : single,
    isList: isListType(type),
    ...(options &&
      single === 'String' && { values: options.map((option) => String(pickOf(option))) }),
  };
};

/** The form's own answers as a field map with one model, `Form`. Bridge it to your own maps for the
 *  lens that `checkDefinition` validates conditions in. A key such as `configuration.rounds` is a
 *  field of the relation `configuration`. */
export const questionsToFieldMap = (questions: readonly FormQuestion[]): LensFieldMap => {
  const models: Record<string, { fields: Fields }> = { Form: { fields: {} } };
  for (const question of addOtherQuestions(questions)) {
    const segments = question.key.split('.');
    const last = segments.pop() as string;
    let model = 'Form';
    for (const segment of segments) {
      const type = `${model}.${segment}`;
      (models[model] as { fields: Fields }).fields[segment] = {
        kind: 'object',
        type,
        relationName: type,
        fromFields: [],
        toFields: [],
      };
      models[type] ??= { fields: {} };
      model = type;
    }
    (models[model] as { fields: Fields }).fields[last] = questionToField(question);
  }
  return { models, enums: {} };
};
