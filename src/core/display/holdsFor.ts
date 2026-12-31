import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';
import { mapTests } from '../shared/mapTests';

/** Whether a condition holds for a record. A test that an answer breaks, such as one of a date that
 *  reads text, fails; the rest of the condition still counts. */
export const holdsFor = (
  condition: Condition,
  record: Readonly<Record<string, unknown>>,
  options: CheckOptions,
): boolean => {
  const tested = mapTests(
    condition,
    (test) => attempt(() => check(test, record, options))[1] === true,
  );
  return check(tested, {}, options) === true;
};
