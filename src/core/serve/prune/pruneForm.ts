import { type Condition, preResolve } from '@inixiative/json-rules';
import { set } from 'es-toolkit/compat';
import { mapTests } from '../../shared/mapTests';
import type { ComposedQuestion, ServedForm } from '../../shared/types';
import { findKnownAnswer } from './findKnownAnswer';
import { getGiven } from './getGiven';
import { getKnown } from './getKnown';
import { pruneQuestion } from './pruneQuestion';
import { resolveByOptions } from './resolveByOptions';
import { resolveKnown } from './resolveKnown';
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
  const given = getGiven({ actor, context });
  const questions = resolvePicks(composed, given, { now });
  const known = getKnown(questions, given);
  const kept: ComposedQuestion[] = [];
  const resolve = (condition: Condition): Condition => {
    const resolved = mapTests(resolveKnown(condition, known, { now }), (test) =>
      resolveByOptions(test, kept, { now }),
    );
    // With nothing more known, this puts together what is left.
    return preResolve(resolved, {}, { now });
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
