import { listFields } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { isWithin } from '../shared/isWithin';
import { listConditions } from '../shared/listConditions';
import { readsPicked } from '../shared/readsPicked';
import type { ComposedQuestion } from '../shared/types';

/** A question reads only the ones above it, so a form is worked out from the top down, once. */
export const validateOrder = (questions: readonly ComposedQuestion[]): void => {
  questions.forEach((question, index) => {
    for (const path of listConditions(question).flatMap(listFields)) {
      const inside = questions.find(({ key }) => key.startsWith(`${path}.`));
      invariant(
        !inside,
        `${question.key} reads ${path}, which is no question; read one in it, such as ${inside?.key}`,
      );
      const notAbove = questions
        .slice(index)
        .find((each) => isWithin(path, each.key) || readsPicked(path, each));
      invariant(!notAbove, `${question.key} reads ${notAbove?.key}, which is not above it`);
    }
  });
};
