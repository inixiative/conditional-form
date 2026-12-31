import { listFields } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import type { ComposedQuestion } from '../shared/types';
import { listConditions } from './listConditions';
import { orderQuestions } from './orderQuestions';
import { validateKeys } from './validateKeys';

/** Throws on a form that can't be worked out, whoever fills it in: questions that decide each other,
 *  two with one key, or a condition on what is only around a question. */
export const validateQuestions = (questions: readonly ComposedQuestion[]): void => {
  const keys = questions.map(({ key }) => key);
  validateKeys(keys);
  for (const question of questions)
    for (const path of listConditions(question).flatMap(listFields)) {
      const inside = keys.find((key) => key.startsWith(`${path}.`));
      invariant(
        !inside,
        `${question.key} reads ${path}, which is no question; read one in it, such as ${inside}`,
      );
    }
  orderQuestions(questions);
};
