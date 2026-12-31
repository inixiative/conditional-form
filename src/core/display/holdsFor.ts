import {
  type CheckOptions,
  type Condition,
  check,
  conditionShape,
  mapCondition,
} from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';

/** Whether a condition holds for a record. A test that an answer breaks, such as one of a date that
 *  reads text, fails; the rest of the condition still counts. */
export const holdsFor = (
  condition: Condition,
  record: Record<string, unknown>,
  options: CheckOptions,
): boolean => {
  const results = mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const test = node as Condition;
      if (['all', 'any', 'if'].includes(String(conditionShape(node)))) return test;
      return attempt(() => check(test, record, options))[1] === true;
    },
  });
  return check(results, {}) === true;
};
