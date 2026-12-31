import { type Condition, listFields, mapCondition, pathSegments } from '@inixiative/json-rules';
import { omit } from 'es-toolkit';

/** What is known for one condition. An answer it compares with another is left out: if the other is
 *  still to come, the test has to wait for the browser, which has both. */
export const listKnownFor = (
  condition: Condition,
  known: Record<string, unknown>,
): Record<string, unknown> => {
  const compared: string[] = [];
  mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const test = node as Condition;
      const [name = ''] = pathSegments(String(node.field ?? ''));
      // The browser has no actor or context, and only their names have a colon.
      if (name && !name.includes(':') && listFields(test).length > 1) compared.push(name);
      return test;
    },
  });
  return omit(known, compared);
};
