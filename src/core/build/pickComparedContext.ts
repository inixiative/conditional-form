import { listFields, pathSegments } from '@inixiative/json-rules';
import { castArray, get, isObject, set } from 'es-toolkit/compat';
import type { FormQuestion } from '../shared/types';
import { listConditions } from './listConditions';
import type { FormContext } from './types';

/** The context values that the tests still in a form compare answers with, as the browser will have
 *  them. Throws on an object, which would bring its other fields along. */
export const pickComparedContext = (
  questions: readonly FormQuestion[],
  context: FormContext,
): FormContext => {
  const picked: FormContext = {};
  const paths = questions.flatMap(listConditions).flatMap(({ condition }) => listFields(condition));
  for (const path of paths) {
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
