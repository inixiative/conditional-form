import { type Condition, mapCondition } from '@inixiative/json-rules';

/** Changes each part of a condition, its single tests first. The rule inside a test of a list stays
 *  as it is, as it reads the list's items. */
export const mapTests = (condition: Condition, change: (test: Condition) => Condition): Condition =>
  mapCondition(condition, { below: () => false, after: (node) => change(node as Condition) });
