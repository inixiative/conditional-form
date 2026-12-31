import { endpointKey } from '@inixiative/json-rules';
import type { ComposedQuestion } from '../shared/types';
import { isWithin } from './isWithin';

/** Whether a path goes to the row that was picked in a question: `context:Template.isPro`. */
export const readsPicked = (path: string, { model }: ComposedQuestion): boolean =>
  model !== undefined && isWithin(path, endpointKey({ fieldMap: 'context', model }));
