import {
  type Condition,
  type ConditionNode,
  listFields,
  pathSegments,
} from '@inixiative/json-rules';
import { ANSWERS } from '../shared/constants';

export const readsAnswers = (node: ConditionNode): boolean =>
  listFields(node as Condition).some((path) => pathSegments(path)[0] === ANSWERS);
