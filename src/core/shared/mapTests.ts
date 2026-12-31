import {
  type Condition,
  type ConditionNode,
  conditionShape,
  mapCondition,
} from '@inixiative/json-rules';

const JOINS = ['all', 'any', 'if'];

/** Rewrites every single test in a condition, and with `mapJoin` each group and `if` after its arms.
 *  A test of a list is one test. */
export const mapTests = (
  condition: Condition,
  mapTest: (test: ConditionNode) => Condition,
  mapJoin = (join: ConditionNode): Condition => join as Condition,
): Condition =>
  mapCondition(condition, {
    below: () => false,
    after: (node) => (JOINS.includes(String(conditionShape(node))) ? mapJoin(node) : mapTest(node)),
  });
