import { type CheckOptions, type Condition, listFields, preResolve } from '@inixiative/json-rules';
import { isEqual } from 'es-toolkit';
import { omit } from 'es-toolkit/compat';
import { mapTests } from '../../shared/mapTests';

/** Settles what it can of a condition with what is known. An answer that is compared with something
 *  waits until that is written in. If the other is still to come, the test is left for the browser,
 *  which has both. */
export const resolveByKnown = (
  condition: Condition,
  known: Record<string, unknown>,
  options: CheckOptions,
): Condition => {
  const compared: string[] = [];
  mapTests(condition, (test) => {
    const { field } = test as { field?: unknown };
    // Only the names of the actor and the context have a colon.
    if (typeof field === 'string' && !field.includes(':') && listFields(test).length > 1)
      compared.push(field);
    return test;
  });
  const resolved = preResolve(condition, omit(known, compared), options);
  return isEqual(resolved, condition) ? resolved : resolveByKnown(resolved, known, options);
};
