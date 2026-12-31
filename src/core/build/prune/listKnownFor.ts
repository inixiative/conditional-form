import {
  type Condition,
  listFields,
  mapCondition,
  pathSegments,
  readOwnPath,
} from '@inixiative/json-rules';
import { omit } from 'es-toolkit';

/** What is known for one condition. When it compares an answer with one still to come, that answer is
 *  left out, so the test stays as it is: the browser has both. */
export const listKnownFor = (
  condition: Condition,
  known: Record<string, unknown>,
): Record<string, unknown> => {
  const compared: string[] = [];
  mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const test = node as Condition;
      const reads = typeof node.field === 'string' ? listFields(test) : [];
      const waits = reads.some((path) => readOwnPath(known, path) === undefined);
      const [name = ''] = pathSegments(String(node.field));
      // The browser has no actor or context, and only their names have a colon.
      if (reads.length > 1 && waits && !name.includes(':')) compared.push(name);
      return test;
    },
  });
  return omit(known, compared);
};
