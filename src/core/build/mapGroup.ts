import type { Condition, ConditionNode } from '@inixiative/json-rules';

export const mapGroup = (
  node: ConditionNode,
  key: 'all' | 'any',
  map: (condition: Condition) => Condition,
): Condition => {
  const decisive = key === 'any';
  const kept: Condition[] = [];
  for (const each of node[key] as Condition[]) {
    const arm = map(each);
    if (arm === decisive) return decisive;
    if (typeof arm !== 'boolean') kept.push(arm);
  }
  if (kept.length === 0) return !decisive;
  return { ...node, [key]: kept } as Condition;
};
