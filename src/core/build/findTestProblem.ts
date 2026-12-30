import type { Condition, ConditionNode } from '@inixiative/json-rules';
import type { ValueType } from '../shared/types';
import { isRangeType, singleTypeOf } from '../shared/typeTraits';
import { listReads } from './listReads';
import type { QuestionRead, QuestionsByKey } from './types';

const DATES = new Set(['Date', 'DateTime']);
const NUMBERS = new Set(['Int', 'Decimal']);

const areComparable = (left: ValueType, right: ValueType): boolean => {
  const types = [singleTypeOf(left), singleTypeOf(right)];
  return (
    types.includes('Json') || types[0] === types[1] || types.every((type) => NUMBERS.has(type))
  );
};

const canReadInside = ({ question: { type }, inside }: QuestionRead): boolean =>
  inside.length === 0 ||
  type === 'Json' ||
  (isRangeType(type) && inside.length === 1 && ['0', '1'].includes(inside[0] as string));

/** Why a test can't work with the questions it reads, or null when it can. */
export const findTestProblem = (
  test: ConditionNode,
  questionsByKey: QuestionsByKey,
): string | null => {
  const { questions, contextPaths } = listReads(test as Condition, questionsByKey);
  if (questions.length === 0) return null;
  if (contextPaths.length > 0 && 'arrayOperator' in test)
    return 'compares a list with the context and an answer in one test';

  const unreadable = questions.find((read) => !canReadInside(read));
  if (unreadable)
    return `reads ${unreadable.inside.join('.')} inside ${unreadable.question.key}, a ${unreadable.question.type}`;
  if ('dateOperator' in test) {
    const wrong = questions.find(
      ({ question: { type } }) => type !== 'Json' && !DATES.has(singleTypeOf(type)),
    );
    if (wrong) return `compares ${wrong.question.key}, a ${wrong.question.type}, as a date`;
  }
  if (typeof test.path !== 'string') return null;

  const readsOf = (field: unknown) =>
    listReads({ field, operator: 'exists' } as Condition, questionsByKey).questions[0];
  const field = readsOf(test.field);
  const compared = readsOf(test.path.replace(/^\$\./, ''));
  if (!compared) return null;
  const { key, type } = compared.question;
  if (field && !areComparable(field.question.type, type))
    return `compares ${field.question.key}, a ${field.question.type}, with ${key}, a ${type}`;
  const isBetween = /^(between|notBetween)$/.test(String(test.operator ?? test.dateOperator));
  const isRange = isRangeType(type) && compared.inside.length === 0;
  if (type !== 'Json' && isBetween !== isRange)
    return isRange
      ? `compares with ${key}, a range, by something other than between`
      : `looks between ${key}, which is not a range`;
  return null;
};
