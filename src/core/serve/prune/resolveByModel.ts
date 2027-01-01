import { type CheckOptions, type Condition, endpointKey } from '@inixiative/json-rules';
import { answerOf } from '../../shared/answerOf';
import { holdsFor } from '../../shared/holdsFor';
import { isList } from '../../shared/isList';
import { readsModel } from '../../shared/readsModel';
import type { ComposedQuestion, OptionValue } from '../../shared/types';
import { resolveByRow } from './resolveByRow';
import { resolveByRows } from './resolveByRows';

type Row = Readonly<Record<string, unknown>>;

/** Whether a condition holds with the row of this answer, or without an answer. */
export type HoldsForAnswer = (condition: Condition, answer?: OptionValue) => boolean;

/** Turns a test of the row that answers a question into one of the answer, which is all the browser
 *  has: `context:Template.isPro` becomes `templateId in ['t1']`. Only the options this person can have
 *  are tried, so no other is named. */
export const resolveByModel = (
  test: Condition,
  kept: readonly ComposedQuestion[],
  known: Row,
  checkOptions: CheckOptions,
): Condition => {
  const question = kept.find((each) => readsModel(test, each));
  if (!question) return test;
  const { key, type, model = '', options = [] } = question;
  const field = endpointKey({ fieldMap: 'context', model });
  const rows = [known[field] ?? []].flat() as Row[];
  const rowsById = new Map(rows.map((row) => [String(row.id), row]));
  const holdsForAnswer: HoldsForAnswer = (condition, answer) => {
    const row = answer === undefined ? undefined : (rowsById.get(String(answer)) ?? {});
    return holdsFor(condition, { ...known, [field]: isList(type) ? [row] : row }, checkOptions);
  };
  return (isList(type) ? resolveByRows : resolveByRow)(
    test,
    key,
    options.map(answerOf),
    holdsForAnswer,
  );
};
