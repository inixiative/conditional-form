import { type Condition, endpointKey, preResolve } from '@inixiative/json-rules';
import { omit } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import { mapTests } from '../../shared/mapTests';
import type { ComposedQuestion, ServedForm } from '../../shared/types';
import { findKnownAnswer } from './findKnownAnswer';
import { getKnown } from './getKnown';
import { pruneQuestion } from './pruneQuestion';
import { resolveByKnown } from './resolveByKnown';
import { resolveByModel } from './resolveByModel';
import { resolveByOptions } from './resolveByOptions';

type Row = Readonly<Record<string, unknown>>;

export type PruneFormOptions = {
  /** Who fills the form in. Conditions read `actor:User.role`. */
  actor?: { model: string; record: Record<string, unknown> };
  /** Where the form is shown, or anything else, by model. Conditions read `context:Account.region`.
   *  A list holds the rows that are a question's options, by `id`. */
  context?: Readonly<Record<string, Row | readonly Row[]>>;
  /** Defaults to the current time. */
  now?: Date;
};

/** Leaves out what this person can't get to, and writes what is known into the conditions that stay.
 *  A question reads only the ones above it, so once from the top is enough. */
export const pruneForm = (
  questions: readonly ComposedQuestion[],
  { actor, context, now = new Date() }: PruneFormOptions,
): ServedForm => {
  const known = getKnown(questions, { actor, context });
  const kept: ComposedQuestion[] = [];
  const resolve = (condition: Condition): Condition => {
    const byModel = mapTests(condition, (test) => resolveByModel(test, kept, known, { now }));
    const byOptions = mapTests(resolveByKnown(byModel, known, { now }), (test) =>
      resolveByOptions(test, kept, { now }),
    );
    // With nothing more known, this puts together what is left.
    return preResolve(byOptions, {}, { now });
  };

  for (const each of questions) {
    const question = pruneQuestion(each, resolve);
    if (question) kept.push(question);
    // What this person never sees has no answer, and so no row.
    else if (each.model) known[endpointKey({ fieldMap: 'context', model: each.model })] = null;
    const answer = question ? findKnownAnswer(question) : null;
    if (answer !== undefined) set(known, each.key.split('.'), answer);
  }
  // As the browser will have it, so the server works the same form out.
  return JSON.parse(JSON.stringify({ questions: kept.map((each) => omit(each, ['model'])) }));
};
