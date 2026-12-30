import type { ConditionNode } from '@inixiative/json-rules';
import { isListType, isRangeType, singleTypeOf } from '../shared/typeTraits';
import type { QuestionRead } from './types';

type FindListTestProblemOptions = {
  test: ConditionNode;
  field: QuestionRead | undefined;
  readsContext: boolean;
};

/** Why a test of the items of a list can't work with the answers it reads. It may not read the
 *  context as well: the built form would have to carry every item. */
export const findListTestProblem = ({
  test,
  field,
  readsContext,
}: FindListTestProblemOptions): string | null => {
  if (readsContext) return 'compares a list with the context and an answer in one test';
  if (!field) return null;
  const { key, type } = field.question;
  if (type === 'Json') return null;
  if (field.inside.length > 0 || !(isListType(type) || isRangeType(type)))
    return `reads ${key}, a ${type}, as a list`;
  const { mode } = (test.aggregate ?? {}) as { mode?: string };
  const isNumeric = ['Int', 'Decimal'].includes(singleTypeOf(type));
  return (mode === 'sum' || mode === 'avg') && !isNumeric
    ? `adds up ${key}, a ${type}, which has no numbers`
    : null;
};
