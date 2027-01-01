import { type Condition, endpointKey, listFields } from '@inixiative/json-rules';
import { isWithin } from './isWithin';
import type { ComposedQuestion } from './types';

/** Whether a condition reads the row that answers a question: `context:Template.isPro`, for a question
 *  with the model `Template`. */
export const readsModel = (condition: Condition, { model }: ComposedQuestion): boolean =>
  model !== undefined &&
  listFields(condition).some((path) => isWithin(path, endpointKey({ fieldMap: 'context', model })));
