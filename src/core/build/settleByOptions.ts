import type { CheckOptions, Condition, ConditionNode } from '@inixiative/json-rules';
import { holdsFor } from '../shared/holdsFor';
import { mapTests } from '../shared/mapTests';
import { pickOf } from '../shared/pickOf';
import type { Answers, ComposedQuestion } from '../shared/types';
import { listAnswersRead } from './listAnswersRead';

// What asks the same of each pick in a list, so the picks one by one speak for any of them.
const ASKED_OF_EACH_PICK = ['contains', 'notContains', 'any', 'none', 'all'];

const asksEachPick = (test: ConditionNode, key: string): boolean =>
  test.field === key &&
  ASKED_OF_EACH_PICK.includes(String(test.arrayOperator ?? test.operator)) &&
  listAnswersRead({ ...test, field: '_' } as Condition, [key]).length === 0;

/** Answers what comes out the same whichever of a question's options is picked, or none: what waits
 *  for an option this person can't have never holds. */
export const settleByOptions = (
  condition: Condition,
  unanswered: ReadonlyMap<string, ComposedQuestion>,
  rowWith: (answers: Answers) => Record<string, unknown>,
  checkOptions: CheckOptions,
): Condition => {
  const settle = (node: ConditionNode, isJoin: boolean): Condition => {
    const unsettled = node as Condition;
    const [key = '', ...others] = listAnswersRead(unsettled, unanswered.keys());
    const { type = '', options } = unanswered.get(key) ?? {};
    if (!options || others.length > 0) return unsettled;
    const isList = type.endsWith('[]');
    if (isList && (isJoin || !asksEachPick(node, key))) return unsettled;

    const holdsWith = (answer: Answers) => holdsFor(unsettled, rowWith(answer), checkOptions);
    const whenUnanswered = holdsWith({});
    const isSettled = options
      .map(pickOf)
      .every((pick) => holdsWith({ [key]: isList ? [pick] : pick }) === whenUnanswered);
    return isSettled ? whenUnanswered : unsettled;
  };
  return mapTests(
    condition,
    (test) => settle(test, false),
    (join) => settle(join, true),
  );
};
