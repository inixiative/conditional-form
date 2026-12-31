import {
  type CheckOptions,
  type Condition,
  listBindings,
  preResolve,
} from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { set } from 'es-toolkit/compat';
import type { BuiltForm, ComposedQuestion } from '../shared/types';
import { findSettledAnswer } from './findSettledAnswer';
import { listConditions } from './listConditions';
import { listKnown } from './listKnown';
import { orderQuestions } from './orderQuestions';
import { settleByOptions } from './settleByOptions';
import { validateQuestions } from './validateQuestions';

export type BuildFormOptions = {
  /** From `composeForm` or `composeFreeForm`. */
  questions: readonly ComposedQuestion[];
  /** Who fills the form in. Conditions read `actor:User.role`. */
  actor?: { model: string; record: Record<string, unknown> };
  /** Where the form is shown, or anything else, by model. Conditions read `context:Account.region`. */
  context?: Readonly<Record<string, Record<string, unknown>>>;
  /** The values of `{ bind }` in conditions. */
  bindings?: CheckOptions['bindings'];
  /** Defaults to the current time. */
  now?: Date;
};

/** Builds one person's form from the total one. What the actor, the context and the bindings decide
 *  is worked out and written in, and every question and option that can't be reached is left out. */
export const buildForm = (options: BuildFormOptions): BuiltForm => {
  const { questions, bindings = {}, now = new Date() } = options;
  validateQuestions(questions);
  const conditions = questions.flatMap(listConditions);
  // The browser has no bindings, so none may be left in the form.
  for (const name of conditions.flatMap((each) => listBindings(each, { required: true })))
    invariant(Object.hasOwn(bindings, name), `no binding for ${name}`);

  const known = listKnown(conditions, options);
  const built = new Map<string, ComposedQuestion>();
  const checkOptions = { bindings, now };
  const resolve = (condition: Condition): Condition =>
    preResolve(settleByOptions(condition, built, checkOptions), known, checkOptions);
  const resolveConditions = <Value extends { conditions: Condition }>(value: Value): Value => ({
    ...value,
    conditions: resolve(value.conditions),
  });

  for (const each of orderQuestions(questions)) {
    const question = resolveConditions(each);
    if (question.conditions !== false) {
      question.reask = resolve(question.reask);
      question.options = question.options
        ?.map(resolveConditions)
        .filter((option) => option.conditions !== false);
    }
    const isLeftOut = question.conditions === false || question.options?.length === 0;
    if (!isLeftOut) built.set(question.key, question);
    const answer = isLeftOut ? null : findSettledAnswer(question);
    if (answer !== undefined) set(known, question.key.split('.'), answer);
  }

  const form: BuiltForm = {
    questions: questions
      .flatMap(({ key }) => built.get(key) ?? [])
      .map((question) => ({
        ...question,
        required: resolve(question.required),
        reask: resolve(question.reask),
      })),
    evaluationOrder: [...built.keys()],
  };
  // As the browser will have it, so the server works the same form out.
  return JSON.parse(JSON.stringify(form));
};
