import type { Condition, ConditionNode } from '@inixiative/json-rules';
import { mapGroup } from './mapGroup';
import { mapIf } from './mapIf';

/** Rewrites every single test in a condition, and folds the `true` and `false` it leaves behind.
 *  An arm the fold has already decided is not visited. */
export const mapLeaves = (
  condition: Condition,
  mapLeaf: (node: ConditionNode) => Condition,
): Condition => {
  if (typeof condition === 'boolean') return condition;
  const node = condition as ConditionNode;
  const map = (each: Condition) => mapLeaves(each, mapLeaf);
  if (Array.isArray(node.all)) return mapGroup(node, 'all', map);
  if (Array.isArray(node.any)) return mapGroup(node, 'any', map);
  if ('if' in node) return mapIf(node, map);
  return mapLeaf(node);
};
