import type { Condition, ConditionNode } from '@inixiative/json-rules';
import { castArray } from 'es-toolkit/compat';
import { pickOf } from '../shared/pickOf';
import { isListType } from '../shared/typeTraits';
import { listReads } from './listReads';
import type { QuestionsByKey } from './types';

const PLAIN_KEYS = new Set(['field', 'operator', 'value', 'error']);
const WHOLE_VALUE = new Set(['equals', 'notEquals', 'in', 'notIn']);
const ONE_PICK = new Set(['contains', 'notContains']);

/** The values a test looks for that its question doesn't offer. */
export const listUnknownOptions = (
  test: ConditionNode,
  questionsByKey: QuestionsByKey,
): unknown[] => {
  if (!('value' in test) || !Object.keys(test).every((key) => PLAIN_KEYS.has(key))) return [];
  const [read] = listReads(test as Condition, questionsByKey).questions;
  if (!read?.question.options) return [];
  const operators = isListType(read.question.type) ? ONE_PICK : WHOLE_VALUE;
  if (!operators.has(String(test.operator))) return [];
  const offered = new Set<unknown>(read.question.options.map(pickOf));
  return castArray(test.value).filter((value) => value !== null && !offered.has(value));
};
