import type { Condition, ConditionNode } from '@inixiative/json-rules';

/** Rewrites every single test in a condition, and folds the `true` and `false` it leaves behind.
 *  An arm the fold has already decided is not visited. */
export const mapTests = (
  condition: Condition,
  mapTest: (test: Condition) => Condition,
): Condition => {
  if (typeof condition === 'boolean') return condition;
  const node = condition as ConditionNode;
  const map = (each: unknown) => mapTests(each as Condition, mapTest);
  if ('if' in node) {
    const { then, else: otherwise = true } = node;
    const test = map(node.if);
    if (typeof test === 'boolean') return map(test ? then : otherwise);
    return { ...node, if: test, then: map(then), else: map(otherwise) } as Condition;
  }

  const group = ['all', 'any'].find((key) => Array.isArray(node[key]));
  if (!group) return mapTest(condition);
  const decisive = group === 'any';
  const kept: Condition[] = [];
  for (const each of node[group] as Condition[]) {
    const arm = map(each);
    if (arm === decisive) return decisive;
    if (typeof arm !== 'boolean') kept.push(arm);
  }
  return kept.length > 0 ? ({ ...node, [group]: kept } as Condition) : !decisive;
};
