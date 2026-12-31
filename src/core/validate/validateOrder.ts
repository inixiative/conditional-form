import { listFields } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { isWithin } from '../shared/isWithin';
import { listConditions } from '../shared/listConditions';
import { readsModel } from '../shared/readsModel';
import type { ComposedQuestion } from '../shared/types';

/** A question reads only the ones above it, so a form is worked out from the top down, once. */
export const validateOrder = (questions: readonly ComposedQuestion[]): void => {
  questions.forEach((question, index) => {
    const conditions = listConditions(question);
    for (const path of conditions.flatMap(listFields)) {
      const inside = questions.find(({ key }) => key.startsWith(`${path}.`));
      invariant(
        !inside,
        `${question.key} reads ${path}, which is no question; read one in it, such as ${inside?.key}`,
      );
      const notAbove = questions.slice(index).find(({ key }) => isWithin(path, key));
      invariant(!notAbove, `${question.key} reads ${notAbove?.key}, which is not above it`);
    }
    const notAbove = questions
      .slice(index)
      .find((each) => conditions.some((condition) => readsModel(condition, each)));
    invariant(!notAbove, `${question.key} reads ${notAbove?.key}, which is not above it`);
  });
};
