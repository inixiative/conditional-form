import { type CheckOptions, type Condition, listFields, preResolve } from '@inixiative/json-rules';
import { answersToRecord } from '../shared/answersToRecord';
import type { Answers, BuiltForm, ComposedQuestion } from '../shared/types';
import { findSettledAnswer } from './findSettledAnswer';
import { isReadBy } from './isReadBy';
import { keepQuestion } from './keepQuestion';
import { nullWhereMissing } from './nullWhereMissing';
import { orderQuestions } from './orderQuestions';
import { rowWithActorAndContext } from './rowWithActorAndContext';
import { settleByOptions } from './settleByOptions';
import { validateBindings } from './validateBindings';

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
export const buildForm = ({
  questions,
  actor,
  context,
  bindings,
  now = new Date(),
}: BuildFormOptions): BuiltForm => {
  validateBindings(questions, bindings);
  const checkOptions = { bindings, now };
  const given = rowWithActorAndContext({ actor, context });
  const kept = new Map<string, ComposedQuestion>();
  const unanswered = new Map<string, ComposedQuestion>();
  const settledAnswers: Answers = {};

  const rowWith = (answers: Answers) => ({
    ...answersToRecord({ ...settledAnswers, ...answers }),
    ...given,
  });
  const apply = (condition: Condition): Condition => {
    const settled = settleByOptions(condition, unanswered, rowWith, checkOptions);
    // What no question can still answer is known to be empty.
    const closed = listFields(settled).filter(
      (path) => ![...unanswered.keys()].some((key) => isReadBy(key, path)),
    );
    const left = preResolve(settled, nullWhereMissing(rowWith({}), closed), checkOptions);
    // As the browser will have it, so the server works the same form out.
    return JSON.parse(JSON.stringify(left));
  };

  for (const each of orderQuestions(questions)) {
    const question = keepQuestion(each, apply);
    if (!question) continue;
    kept.set(question.key, question);
    const answer = findSettledAnswer(question);
    if (answer === undefined) unanswered.set(question.key, question);
    else settledAnswers[question.key] = answer;
  }
  return {
    questions: questions.flatMap(({ key }): ComposedQuestion[] => {
      const question = kept.get(key);
      return question ? [{ ...question, required: apply(question.required) }] : [];
    }),
    evaluationOrder: [...kept.keys()],
  };
};
