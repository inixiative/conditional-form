import type { Condition, ConditionNode } from '@inixiative/json-rules';

const mapGroup = (
  node: ConditionNode,
  key: 'all' | 'any',
  leaf: (node: ConditionNode) => Condition,
): Condition => {
  const absorbing = key === 'any';
  const kept: Condition[] = [];
  for (const each of node[key] as Condition[]) {
    const arm = mapLeaves(each, leaf);
    if (arm === absorbing) return absorbing;
    if (typeof arm !== 'boolean') kept.push(arm);
  }
  if (kept.length === 0) return !absorbing;
  return { ...node, [key]: kept } as Condition;
};

const mapIf = (node: ConditionNode, leaf: (node: ConditionNode) => Condition): Condition => {
  const test = mapLeaves(node.if as Condition, leaf);
  const then = () => mapLeaves(node.then as Condition, leaf);
  const otherwise = () =>
    node.else === undefined ? true : mapLeaves(node.else as Condition, leaf);
  if (test === true) return then();
  if (test === false) return otherwise();
  return { ...node, if: test, then: then(), else: otherwise() } as Condition;
};

/** Rewrites every field, date, array and aggregate node of a condition, whole, and folds the
 *  `true` and `false` it leaves behind. An arm the fold has already decided is not visited. */
export const mapLeaves = (
  condition: Condition,
  leaf: (node: ConditionNode) => Condition,
): Condition => {
  if (typeof condition === 'boolean') return condition;
  const node = condition as ConditionNode;
  if (Array.isArray(node.all)) return mapGroup(node, 'all', leaf);
  if (Array.isArray(node.any)) return mapGroup(node, 'any', leaf);
  if ('if' in node) return mapIf(node, leaf);
  return leaf(node);
};
