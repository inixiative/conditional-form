import type { CheckOptions } from '@inixiative/json-rules';
import { omit } from 'es-toolkit';
import { findPicker } from '../../shared/findPicker';
import { mapTests } from '../../shared/mapTests';
import type { ComposedQuestion } from '../../shared/types';
import { mapConditions } from '../mapConditions';
import { resolvePicked } from './resolvePicked';

/** The questions with each test of a picked row turned into one of the pick, so that no row is
 *  needed in the browser. */
export const resolvePicks = (
  questions: readonly ComposedQuestion[],
  given: Readonly<Record<string, unknown>>,
  checkOptions: CheckOptions,
): ComposedQuestion[] =>
  questions.map((question) =>
    mapConditions(omit(question, ['model']), (condition) =>
      mapTests(condition, (test) => {
        const picker = findPicker(test, questions);
        return picker ? resolvePicked(test, picker, given, checkOptions) : test;
      }),
    ),
  );
