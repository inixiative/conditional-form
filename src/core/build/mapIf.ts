import type { Condition, ConditionNode } from '@inixiative/json-rules';

export const mapIf = (node: ConditionNode, map: (condition: Condition) => Condition): Condition => {
  const test = map(node.if as Condition);
  const otherwise = (node.else ?? true) as Condition;
  if (test === true) return map(node.then as Condition);
  if (test === false) return map(otherwise);
  return {
    ...node,
    if: test,
    then: map(node.then as Condition),
    else: map(otherwise),
  } as Condition;
};
