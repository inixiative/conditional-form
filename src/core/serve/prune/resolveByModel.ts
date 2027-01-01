import { type CheckOptions, type Condition, check, endpointKey } from '@inixiative/json-rules';
import { attempt, keyBy } from 'es-toolkit';
import { answerOf } from '../../shared/answerOf';
import { isList } from '../../shared/isList';
import { readsModel } from '../../shared/readsModel';
import type { ComposedQuestion, OptionValue } from '../../shared/types';
import { resolveByRow } from './resolveByRow';
import { resolveByRows } from './resolveByRows';

type Row = Readonly<Record<string, unknown>>;

/** What each option answers, with the row that has its id. */
export type OptionRow = { answer: OptionValue; row: Row | undefined };

/** Turns a test of the row that answers a question into one of the answer, which is all the browser
 *  has: `context:Template.isPro` becomes `templateId in ['t1']`. */
export const resolveByModel = (
  test: Condition,
  questions: readonly ComposedQuestion[],
  known: Row,
  checkOptions: CheckOptions,
): Condition => {
  const question = questions.find((each) => readsModel(test, each));
  if (!question) return test;
  const { key, type, model = '', options = [] } = question;
  const field = endpointKey({ fieldMap: 'context', model });
  const rowsById = keyBy([known[field] ?? []].flat() as Row[], ({ id }) => String(id));
  const rows = options.map(answerOf).map((answer) => ({ answer, row: rowsById[String(answer)] }));
  const holds = (condition: Condition, context: unknown) =>
    attempt(() => check(condition, { ...known, [field]: context }, checkOptions))[1] === true;
  return (isList(type) ? resolveByRows : resolveByRow)(test, key, rows, holds);
};
