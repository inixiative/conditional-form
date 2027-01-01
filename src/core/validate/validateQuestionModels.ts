import { type Condition, endpointKey, listFields } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { isList } from '../shared/isList';
import { isWithin } from '../shared/isWithin';
import { listConditions } from '../shared/listConditions';
import { mapTests } from '../shared/mapTests';
import { readsModel } from '../shared/readsModel';
import type { ComposedQuestion } from '../shared/types';

/** A test of the row that answers a question is worked out for each option before the form is sent, so
 *  it can wait for no other answer. */
export const validateQuestionModels = (questions: readonly ComposedQuestion[]): void => {
  questions.forEach(({ key, model, options }, index) => {
    if (model === undefined) return;
    invariant(model && typeof model === 'string', `the model of ${key} must be a name`);
    invariant(options?.length, `${key} has the model ${model}, so it needs options`);
    const twin = questions.slice(0, index).find((each) => each.model === model);
    invariant(
      !twin,
      `${twin?.key} and ${key} both have the model ${model}; give one a name of its own`,
    );
  });

  for (const question of questions) {
    const validateTest = (test: Condition): Condition => {
      const source = questions.find((each) => readsModel(test, each));
      if (!source) return test;
      const { key, model = '', type } = source;
      const other = questions.find(
        (each) =>
          (each !== source && readsModel(test, each)) ||
          listFields(test).some((path) => isWithin(path, each.key)),
      );
      invariant(
        !other,
        `${question.key} compares the ${model} of ${key} with the answer to ${other?.key}; compare it with a value, the actor or the context`,
      );
      const rows = endpointKey({ fieldMap: 'context', model });
      const { field, arrayOperator, orderBy, take, skip } = test as Record<string, unknown>;
      const isOfEach = field === rows && arrayOperator && !(orderBy ?? take ?? skip);
      invariant(
        isList(type) || !(field === rows && arrayOperator),
        `${key} takes one answer, so ${question.key} must read ${rows} without an arrayOperator`,
      );
      invariant(
        !isList(type) || isOfEach,
        `${key} takes several answers, so ${question.key} must read ${rows} with an arrayOperator, and without an order`,
      );
      return test;
    };
    for (const condition of listConditions(question)) mapTests(condition, validateTest);
  }
};
