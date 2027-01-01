import { endpointKey, listFields } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { isWithin } from '../shared/isWithin';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';
import type { PruneFormOptions } from './prune/pruneForm';

/** A field of a list of rows is read for the row that answers a question, so one must have the model. */
export const validateContext = (
  questions: readonly ComposedQuestion[],
  context: PruneFormOptions['context'] = {},
): void => {
  for (const [model, rows] of Object.entries(context)) {
    if (!Array.isArray(rows) || questions.some((question) => question.model === model)) continue;
    const name = endpointKey({ fieldMap: 'context', model });
    for (const question of questions) {
      const path = listConditions(question)
        .flatMap(listFields)
        .find((each) => each !== name && isWithin(each, name));
      invariant(
        !path,
        `${question.key} reads ${path}, and ${name} is a list of rows; put the model ${model} on the question they are the options of`,
      );
    }
  }
};
