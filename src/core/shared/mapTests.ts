import { type Condition, conditionShape, mapCondition } from '@inixiative/json-rules';

/** Changes each single test of a condition, and leaves the `all`, `any` and `if` around them. The
 *  rule inside a test of a list stays as it is too, as it reads the list's items. */
export const mapTests = (condition: Condition, change: (test: Condition) => Condition): Condition =>
  mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const part = node as Condition;
      return ['all', 'any', 'if'].includes(conditionShape(part) ?? '') ? part : change(part);
    },
  });
