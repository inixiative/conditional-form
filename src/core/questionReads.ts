import {
  type Condition,
  type ConditionNode,
  listFields,
  pathSegments,
} from '@inixiative/json-rules';
import { isPlainObject, uniq } from 'es-toolkit';
import { mapLeaves } from './mapLeaves';

export const ANSWERS = 'answers';

const NAMING_KEYS = new Set(['field', 'operator', 'value', 'coerceType', 'error']);
const ROW_SET_OPERATORS = new Set(['any', 'none', 'atLeast', 'atMost', 'exactly']);
const WINDOW_KEYS = ['filter', 'orderBy', 'skip', 'take'];

export const readsAnswers = (node: ConditionNode): boolean =>
  listFields(node as Condition).some((path) => pathSegments(path)[0] === ANSWERS);

const idsNamedBy = (clause: unknown, questionPath: string): string[] | null => {
  if (!isPlainObject(clause) || clause.field !== questionPath) return null;
  if (!Object.keys(clause).every((key) => NAMING_KEYS.has(key))) return null;
  if (clause.coerceType !== undefined && clause.coerceType !== 'String') return null;
  if (clause.operator === 'equals' && typeof clause.value === 'string') return [clause.value];
  if (clause.operator !== 'in' || !Array.isArray(clause.value)) return null;
  return clause.value.every((id) => typeof id === 'string') ? clause.value : null;
};

const questionIdsOf = (node: ConditionNode, questionPath: string): string[] => {
  const isRowTest =
    node.field === ANSWERS &&
    ROW_SET_OPERATORS.has(String(node.arrayOperator)) &&
    !WINDOW_KEYS.some((key) => key in node);
  const readsAnswersAgain = readsAnswers({ ...node, field: `not_${ANSWERS}` });
  const { condition } = node;
  if (!isRowTest || readsAnswersAgain || !isPlainObject(condition))
    throw new Error('reads the answers without naming a question');

  const clauses = Array.isArray(condition.all) ? condition.all : [condition];
  for (const clause of clauses) {
    const ids = idsNamedBy(clause, questionPath);
    if (ids) return ids;
  }
  throw new Error(`reads the answers without naming a question by ${questionPath}`);
};

const leavesOf = (condition: Condition): ConditionNode[] => {
  const leaves: ConditionNode[] = [];
  mapLeaves(condition, (node) => {
    leaves.push(node);
    return node as Condition;
  });
  return leaves;
};

const readsDate = ({ condition }: ConditionNode): boolean =>
  leavesOf(condition as Condition).some((node) => 'dateOperator' in node);

export type QuestionReads = {
  questionIds: string[];
  /** Those whose answer is compared as a date. */
  dateQuestionIds: string[];
};

/** The questions whose answers a condition reads. Throws where it reads answers without naming
 *  the question by `equals` or `in`: what it depends on would be unknown. */
export const questionReads = (condition: Condition, questionPath: string): QuestionReads => {
  const reads = leavesOf(condition)
    .filter(readsAnswers)
    .map((node) => ({ ids: questionIdsOf(node, questionPath), asDate: readsDate(node) }));
  return {
    questionIds: uniq(reads.flatMap(({ ids }) => ids)),
    dateQuestionIds: uniq(reads.flatMap(({ ids, asDate }) => (asDate ? ids : []))),
  };
};
