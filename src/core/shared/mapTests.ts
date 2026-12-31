import { type Condition, conditionShape, mapCondition } from '@inixiative/json-rules';

/** Changes each single test of a condition. The rule inside a test of a list stays as it is, as it
 *  reads the list's items. */
export const mapTests = (condition: Condition, change: (test: Condition) => Condition): Condition =>
  mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const part = node as Condition;
      return ['all', 'any', 'if'].includes(conditionShape(part) ?? '') ? part : change(part);
    },
  });
