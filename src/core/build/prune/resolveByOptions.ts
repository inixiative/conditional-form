import {
  type CheckOptions,
  type Condition,
  check,
  listFields,
  mapCondition,
} from '@inixiative/json-rules';
import { uniq } from 'es-toolkit';
import { answersToRecord } from '../../shared/answersToRecord';
import { pickOf } from '../../shared/pickOf';
import type { ComposedQuestion } from '../../shared/types';

/** Answers each test of a question that comes out the same whichever option is picked, or none. So
 *  what waits for an option this person can't have never holds. */
export const resolveByOptions = (
  condition: Condition,
  questions: readonly ComposedQuestion[],
  checkOptions: CheckOptions,
): Condition =>
  mapCondition(condition, {
    below: () => false,
    after: (node) => {
      const test = node as Condition;
      const { key, type, options } = questions.find((each) => each.key === node.field) ?? {};
      if (!key || !options || listFields(test).length > 1) return test;
      const isList = type?.endsWith('[]');
      // Of a list, only these ask each pick by itself.
      if (isList && !['contains', 'notContains'].includes(String(node.operator))) return test;
      const answers = options.map(pickOf).map((pick) => (isList ? [pick] : pick));
      const results = [undefined, ...answers].map(
        (answer) => check(test, answersToRecord({ [key]: answer }), checkOptions) === true,
      );
      return uniq(results).length === 1 ? (results[0] as boolean) : test;
    },
  });
