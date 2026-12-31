import { type CheckOptions, type Condition, check, mapCondition } from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';

/** Whether a condition holds for a record, worked out from its single tests up. A test that an answer
 *  breaks, such as one of a date that reads text, fails; the rest of the condition still counts. */
export const holdsFor = (
  condition: Condition,
  record: Record<string, unknown>,
  options: CheckOptions,
): boolean =>
  mapCondition(condition, {
    // What is inside a test of a list reads its items, not the record.
    below: () => false,
    after: (node) => attempt(() => check(node as Condition, record, options))[1] === true,
  }) === true;
