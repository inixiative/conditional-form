import { type Condition, pathSegments } from '@inixiative/json-rules';

/** Throws when a list test that waits for an answer also tests the context by itself, which would
 *  send that context value to the browser for no comparison with an answer. */
export const refuseContextInList = (test: Condition): void => {
  const node = Object(test);
  if (!('arrayOperator' in node || 'aggregate' in node)) return;
  JSON.stringify(node, (name, value) => {
    if (name !== 'field' || typeof value !== 'string') return value;
    const root = pathSegments(value).find((segment) => !/^\$+$/.test(String(segment)));
    if (String(root).includes(':'))
      throw new Error(`a list test reads ${value} by itself; test it outside the list`);
    return value;
  });
};
