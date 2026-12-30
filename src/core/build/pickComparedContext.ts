import { listFields, pathSegments } from '@inixiative/json-rules';
import { isNotNil } from 'es-toolkit';
import { castArray, get, isObject, set } from 'es-toolkit/compat';
import type { ComposedQuestion } from '../shared/types';
import { listShowConditions } from './listShowConditions';

/** The context values that a form still compares answers with, as the browser will have them. Throws
 *  on an object, which would bring its other fields along. */
export const pickComparedContext = (
  questions: readonly ComposedQuestion[],
  context: Readonly<Record<string, unknown>>,
): Record<string, unknown> => {
  const picked: Record<string, unknown> = {};
  const conditions = questions.flatMap((question) => [
    ...listShowConditions(question),
    ...[question.requiredWhen].filter(isNotNil),
  ]);
  for (const path of conditions.flatMap((condition) => listFields(condition))) {
    const segments = pathSegments(path);
    if (!segments[0]?.includes(':')) continue;
    const json = JSON.stringify(get(context, segments));
    if (json === undefined) continue;
    const value: unknown = JSON.parse(json);
    if (castArray(value).some(isObject))
      throw new Error(`a condition compares an answer with ${path}, an object; name a field of it`);
    set(picked, segments, value);
  }
  return picked;
};
