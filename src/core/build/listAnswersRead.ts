import { type Condition, listFields, pathSegments } from '@inixiative/json-rules';

/** The questions whose answers a condition reads: `configuration.rounds` for a path to it, into it
 *  or to the `configuration` around it. */
export const listAnswersRead = (condition: Condition, keys: Iterable<string>): string[] => {
  const paths = listFields(condition).map((path) => `${pathSegments(path).join('.')}.`);
  return [...keys].filter((key) =>
    paths.some((path) => path.startsWith(`${key}.`) || `${key}.`.startsWith(path)),
  );
};
