import { pathSegments } from '@inixiative/json-rules';

/** Whether a path is that of an answer, or goes into it: `days` and `days.0` for `days`. */
export const isWithin = (path: string, key: string): boolean =>
  `${pathSegments(path).join('.')}.`.startsWith(`${key}.`);
