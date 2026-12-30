import { type Condition, pathSegments } from '@inixiative/json-rules';
import { get, set } from 'es-toolkit/compat';
import type { FormQuestion } from '../shared/types';
import { listConditions } from './listConditions';
import { listLeaves } from './listLeaves';
import { listReads } from './listReads';
import type { FormContext } from './types';

/** The context values that the tests still in a form compare answers with. */
export const pickComparedContext = (
  questions: readonly FormQuestion[],
  context: FormContext,
): FormContext => {
  const picked: FormContext = {};
  const tests = questions.flatMap(listConditions).flatMap(({ condition }) => listLeaves(condition));
  for (const test of tests)
    for (const path of listReads(test as Condition, new Map()).contextPaths) {
      const segments = pathSegments(path).map(String);
      const value = get(context, segments);
      if (value !== undefined) set(picked, segments, value);
    }
  return picked;
};
