import { type Condition, listFields } from '@inixiative/json-rules';
import { isReadBy } from './isReadBy';

/** The questions whose answers a condition reads. */
export const listAnswersRead = (condition: Condition, keys: Iterable<string>): string[] => {
  const paths = listFields(condition);
  return [...keys].filter((key) => paths.some((path) => isReadBy(key, path)));
};
