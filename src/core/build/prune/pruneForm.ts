import { type Condition, preResolve } from '@inixiative/json-rules';
import { set } from 'es-toolkit/compat';
import type { BuiltForm, ComposedQuestion } from '../../shared/types';
import { findKnownAnswer } from './findKnownAnswer';
import { listKnown } from './listKnown';
import { listKnownFor } from './listKnownFor';
import { pruneQuestion } from './pruneQuestion';
import { resolveByOptions } from './resolveByOptions';

export type PruneFormOptions = {
  /** Who fills the form in. Conditions read `actor:User.role`. */
  actor?: { model: string; record: Record<string, unknown> };
  /** Where the form is shown, or anything else, by model. Conditions read `context:Account.region`. */
  context?: Readonly<Record<string, Record<string, unknown>>>;
  /** Defaults to the current time. */
  now?: Date;
};

/** Leaves out what this person can't get to, and writes what is known into the conditions that stay.
 *  A question reads only the ones above it, so once from the top is enough. */
export const pruneForm = (
  questions: readonly ComposedQuestion[],
  { actor, context, now = new Date() }: PruneFormOptions,
): BuiltForm => {
  const known = listKnown(questions, { actor, context });
  const kept: ComposedQuestion[] = [];
  const resolveOnce = (condition: Condition): Condition =>
    preResolve(resolveByOptions(condition, kept, { now }), listKnownFor(condition, known), { now });
  // Twice, as a known value written in the first time can be one that no option has.
  const resolve = (condition: Condition): Condition => resolveOnce(resolveOnce(condition));

  for (const each of questions) {
    const question = pruneQuestion(each, resolve);
    if (question) kept.push(question);
    const answer = question ? findKnownAnswer(question) : null;
    if (answer !== undefined) set(known, each.key.split('.'), answer);
  }
  // As the browser will have it, so the server works the same form out.
  return JSON.parse(JSON.stringify({ questions: kept }));
};
