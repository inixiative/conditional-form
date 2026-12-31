import {
  type Condition,
  mapCondition,
  mapLeafSources,
  parseScopeRef,
  readOwnPath,
} from '@inixiative/json-rules';
import { castArray, isPlainObject } from 'es-toolkit/compat';

/** Throws on a test that compares with a record of the actor or the context: written into the form,
 *  it would take all its fields to the browser. */
export const refuseWholeRecords = (
  condition: Condition,
  row: Readonly<Record<string, unknown>>,
): void => {
  mapCondition(condition, {
    rewrite: (node) => {
      const refs: unknown[] = [];
      mapLeafSources(node, (source) => {
        refs.push(source.path);
        return source;
      });
      if (!refs.some((ref) => typeof ref === 'string')) return node;
      for (const ref of [!node.aggregate && node.field, ...refs]) {
        if (typeof ref !== 'string') continue;
        const path = parseScopeRef(ref)?.path ?? ref;
        if (castArray(readOwnPath(row, path)).some(isPlainObject))
          throw new Error(`a condition compares with ${path}, a record; name a field of it`);
      }
      return node;
    },
  });
};
