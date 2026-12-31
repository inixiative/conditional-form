import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';
import { mapTests } from './mapTests';

/** Whether a condition holds for a row. A test that an answer breaks, such as one of a date that
 *  reads text, fails; the rest of the condition still counts. */
export const holdsFor = (
  condition: Condition,
  row: Record<string, unknown>,
  options: CheckOptions,
): boolean => {
  const results = mapTests(
    condition,
    (test) => attempt(() => check(test as Condition, row, options))[1] === true,
  );
  return check(results, {}) === true;
};
