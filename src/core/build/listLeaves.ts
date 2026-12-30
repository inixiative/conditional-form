import type { Condition, ConditionNode } from '@inixiative/json-rules';
import { mapLeaves } from './mapLeaves';

export const listLeaves = (condition: Condition): ConditionNode[] => {
  const leaves: ConditionNode[] = [];
  mapLeaves(condition, (node) => {
    leaves.push(node);
    return node as Condition;
  });
  return leaves;
};
