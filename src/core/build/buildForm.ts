import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';
import { answersToRecord } from '../shared/answersToRecord';
import { mapTests } from '../shared/mapTests';
import type { Answers, AnswerValue, BuiltForm, ComposedQuestion } from '../shared/types';
import { isAnsweredByDefault } from './isAnsweredByDefault';
import { keepQuestion } from './keepQuestion';
import { listAnswersRead } from './listAnswersRead';
import { orderQuestions } from './orderQuestions';
import { pickComparedContext } from './pickComparedContext';
import { refuseContextInList } from './refuseContextInList';

export type BuildFormOptions = {
  /** From `composeForm` or `composeFreeForm`. */
  questions: readonly ComposedQuestion[];
  /** Who the form is for, by `map:Model`: `{ 'actor:User': user }`. */
  context: Readonly<Record<string, unknown>>;
  /** `now` defaults to the current time. */
  checkOptions?: CheckOptions;
};

/** Builds one person's form. Every test that waits for no answer is replaced by its result, and what
 *  those results rule out is left out, with whatever depends only on it. A default that is not asked
 *  again is an answer already. */
export const buildForm = ({ questions, context, checkOptions }: BuildFormOptions): BuiltForm => {
  const misnamed = Object.keys(context).find((name) => !name.includes(':'));
  if (misnamed !== undefined)
    throw new Error(`name the context by map:Model (actor:User), not ${misnamed}`);

  const options = { now: new Date(), ...checkOptions };
  const kept = new Map<string, ComposedQuestion>();
  const unanswered = new Set<string>();
  const answers: Answers = {};
  let data = context;
  const apply = (condition: Condition) =>
    mapTests(condition, (test) => {
      if (listAnswersRead(test, unanswered).length === 0)
        return check(test, data, options) === true;
      refuseContextInList(test);
      return test;
    });

  for (const each of orderQuestions(questions)) {
    const question = keepQuestion(each, apply);
    if (!question) continue;
    kept.set(question.key, question);
    if (isAnsweredByDefault(question)) {
      answers[question.key] = question.default as AnswerValue;
      data = { ...context, ...answersToRecord(answers) };
    } else unanswered.add(question.key);
  }
  const keptQuestions = questions.flatMap(({ key }): ComposedQuestion[] => {
    const question = kept.get(key);
    return question ? [{ ...question, required: apply(question.required) }] : [];
  });
  return {
    questions: keptQuestions,
    evaluationOrder: [...kept.keys()],
    context: pickComparedContext(keptQuestions, context),
  };
};
