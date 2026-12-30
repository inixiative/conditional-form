import { type Condition, listFields, pathSegments } from '@inixiative/json-rules';

/** The questions a condition reads the answer of, out of `keys`. */
export const listAnswersRead = (condition: Condition, keys: ReadonlySet<string>): string[] =>
  listFields(condition).flatMap((path) => {
    const segments = pathSegments(path);
    const starts = segments.map((_, index) => segments.slice(0, index + 1).join('.'));
    return starts.find((start) => keys.has(start)) ?? [];
  });
