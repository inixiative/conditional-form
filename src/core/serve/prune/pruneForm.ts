import { type Condition, preResolve } from '@inixiative/json-rules';
import { isEqual } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import type { ComposedQuestion, ServedForm } from '../../shared/types';
import { findKnownAnswer } from './findKnownAnswer';
import { listGiven } from './listGiven';
import { listKnown } from './listKnown';
import { listKnownFor } from './listKnownFor';
import { pruneQuestion } from './pruneQuestion';
import { resolveByOptions } from './resolveByOptions';
import { resolvePicks } from './resolvePicks';

type Row = Readonly<Record<string, unknown>>;

export type PruneFormOptions = {
  /** Who fills the form in. Conditions read `actor:User.role`. */
  actor?: { model: string; record: Record<string, unknown> };
  /** Where the form is shown, or anything else, by model. Conditions read `context:Account.region`.
   *  A list holds the rows a question picks from, by `id`. */
  context?: Readonly<Record<string, Row | readonly Row[]>>;
  /** Defaults to the current time. */
  now?: Date;
};

/** Leaves out what this person can't get to, and writes what is known into the conditions that stay.
 *  A question reads only the ones above it, so once from the top is enough. */
export const pruneForm = (
  composed: readonly ComposedQuestion[],
  { actor, context, now = new Date() }: PruneFormOptions,
): ServedForm => {
  const given = listGiven({ actor, context });
  const questions = resolvePicks(composed, given, { now });
  const known = listKnown(questions, given);
  const kept: ComposedQuestion[] = [];
  const resolveOnce = (condition: Condition): Condition =>
    preResolve(resolveByOptions(condition, kept, { now }), listKnownFor(condition, known), { now });
  // Until nothing changes, as a value written in can decide the test it is in.
  const resolve = (condition: Condition): Condition => {
    const resolved = resolveOnce(condition);
    return isEqual(resolved, condition) ? resolved : resolve(resolved);
  };

  for (const each of questions) {
    const question = pruneQuestion(each, resolve);
    if (question) kept.push(question);
    const answer = question ? findKnownAnswer(question) : null;
    if (answer !== undefined) set(known, each.key.split('.'), answer);
  }
  // As the browser will have it, so the server works the same form out.
  return JSON.parse(JSON.stringify({ questions: kept }));
};
