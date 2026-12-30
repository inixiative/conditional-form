import type { ConditionNode } from '@inixiative/json-rules';
import { isPlainObject } from 'es-toolkit';
import { ANSWERS } from '../shared/constants';
import { namedQuestionIds } from './namedQuestionIds';
import { readsAnswers } from './readsAnswers';

const ROW_OPERATORS = new Set(['any', 'none', 'atLeast', 'atMost', 'exactly']);
const WINDOW_KEYS = ['filter', 'orderBy', 'skip', 'take'];

/** The questions one test of the answers names, or null where it could read any of them. */
export const listQuestionIds = (node: ConditionNode, questionPath: string): string[] | null => {
  if (node.field !== ANSWERS || !ROW_OPERATORS.has(String(node.arrayOperator))) return null;
  if (WINDOW_KEYS.some((key) => key in node)) return null;
  if (readsAnswers({ ...node, field: `not_${ANSWERS}` })) return null;
  const { condition } = node;
  if (!isPlainObject(condition)) return null;

  const clauses: unknown[] = Array.isArray(condition.all) ? condition.all : [condition];
  for (const clause of clauses) {
    const ids = namedQuestionIds(clause, questionPath);
    if (ids) return ids;
  }
  return null;
};
