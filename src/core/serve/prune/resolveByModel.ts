import {
  type ArrayRule,
  type CheckOptions,
  type Condition,
  check,
  endpointKey,
} from '@inixiative/json-rules';
import { attempt, keyBy } from 'es-toolkit';
import { answerOf } from '../../shared/answerOf';
import { readsModel } from '../../shared/readsModel';
import type { ComposedQuestion } from '../../shared/types';

/** Turns a test of the row that answers a question into one of the answer: `context:Template.isPro`
 *  becomes `templateId in ['t1']`. Each option is tried with the row that has its id. */
export const resolveByModel = (
  test: Condition,
  questions: readonly ComposedQuestion[],
  known: Readonly<Record<string, unknown>>,
  checkOptions: CheckOptions,
): Condition => {
  const question = questions.find((each) => readsModel(test, each));
  if (!question) return test;
  const { key, type, model = '', options = [] } = question;
  const field = endpointKey({ fieldMap: 'context', model });
  const rows = [known[field] ?? []].flat() as Record<string, unknown>[];
  const rowsById = keyBy(rows, ({ id }) => String(id));
  const answers = options.map(answerOf);
  const holds = (condition: Condition, row: unknown) =>
    attempt(() => check(condition, { ...known, [field]: row }, checkOptions))[1] === true;

  if (type.endsWith('[]')) {
    const resolveEach = (condition: Condition): Condition => {
      const isOne = { field, arrayOperator: 'any', condition } as Condition;
      const value = answers.filter((answer) => holds(isOne, [rowsById[String(answer)] ?? {}]));
      return { field: '$', operator: 'in', value };
    };
    const { condition, filter } = test as ArrayRule;
    return {
      ...(test as ArrayRule),
      field: key,
      ...(condition !== undefined && { condition: resolveEach(condition) }),
      ...(filter !== undefined && { filter: resolveEach(filter) }),
    } as Condition;
  }
  const holdsForNone = holds(test, undefined);
  const value = answers.filter((answer) => holds(test, rowsById[String(answer)]) !== holdsForNone);
  return { field: key, operator: holdsForNone ? 'notIn' : 'in', value };
};
