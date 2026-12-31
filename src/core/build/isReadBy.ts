import { pathSegments } from '@inixiative/json-rules';

/** Whether a path reads a question's answer: `configuration.rounds` for a path to it, into it or to
 *  the `configuration` around it. */
export const isReadBy = (key: string, path: string): boolean => {
  const read = `${pathSegments(path).join('.')}.`;
  return read.startsWith(`${key}.`) || `${key}.`.startsWith(read);
};
