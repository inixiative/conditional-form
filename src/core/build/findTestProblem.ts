import type { Condition, ConditionNode } from '@inixiative/json-rules';
import type { ValueType } from '../shared/types';
import { isListType, isRangeType, singleTypeOf } from '../shared/typeTraits';
import { findListTestProblem } from './findListTestProblem';
import { listReads } from './listReads';
import type { QuestionRead, QuestionsByKey } from './types';

const DATES = new Set(['Date', 'DateTime']);
const NUMBERS = new Set(['Int', 'Decimal']);
const ORDERED = /^(lessThan|greaterThan)(Equals)?$|^(not)?between$/i;
const EQUAL = /^(notE|e)quals$/;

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

const canBeDate = ({ question: { type } }: QuestionRead): boolean =>
  type === 'Json' || DATES.has(singleTypeOf(type));

const isWholeRange = ({ question: { type }, inside }: QuestionRead): boolean =>
  isRangeType(type) && inside.length === 0;

/** Why a test can't work with the questions it reads, or null when it can. */
export const findTestProblem = (
  test: ConditionNode,
  questionsByKey: QuestionsByKey,
): string | null => {
  const { questions, contextPaths } = listReads(test as Condition, questionsByKey);
  if (questions.length === 0) return null;
  const unreadable = questions.find((read) => !canReadInside(read));
  if (unreadable)
    return `reads ${unreadable.inside.join('.')} inside ${unreadable.question.key}, a ${unreadable.question.type}`;

  const readAt = (path: unknown) =>
    typeof path === 'string'
      ? listReads(
          { field: path.replace(/^\$\./, ''), operator: 'exists' } as Condition,
          questionsByKey,
        ).questions[0]
      : undefined;
  const field = readAt(test.field);
  if ('arrayOperator' in test || 'aggregate' in test || 'filter' in test)
    return findListTestProblem({ test, field, readsContext: contextPaths.length > 0 });

  const compared = readAt(test.path);
  const operator = String(test.operator ?? test.dateOperator);
  if ('dateOperator' in test) {
    const wrong = [field, compared].find((read) => read && !canBeDate(read));
    if (wrong) return `compares ${wrong.question.key}, a ${wrong.question.type}, as a date`;
    if (field && isWholeRange(field))
      return `compares ${field.question.key}, a range, as one date; read an end of it, such as ${field.question.key}.0`;
  } else if (
    [field, compared].some((read) => read && singleTypeOf(read.question.type) === 'DateTime') &&
    (ORDERED.test(operator) || (EQUAL.test(operator) && 'path' in test))
  )
    return `compares a DateTime by ${operator}, which reads it as text; use dateOperator`;
  if (!compared) return null;

  const { key, type } = compared.question;
  if (/matches$/i.test(operator)) return `takes its pattern from the answer to ${key}`;
  if (field && !areComparable(field.question.type, type))
    return `compares ${field.question.key}, a ${field.question.type}, with ${key}, a ${type}`;
  if (type === 'Json') return null;
  if (/^(in|notIn)$/.test(operator) && !isListType(type))
    return `looks in ${key}, which is not a list`;
  const isBetween = /^(between|notBetween)$/.test(operator);
  if (isBetween === isWholeRange(compared)) return null;
  return isBetween
    ? `looks between ${key}, which is not a range`
    : `compares with ${key}, a range, by something other than between`;
};
