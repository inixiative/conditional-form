import { type CheckOptions, check } from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';
import { answersToRecord } from '../shared/answersToRecord';
import { isUnanswered } from '../shared/isUnanswered';
import { mapTests } from '../shared/mapTests';
import type { Answers, AnswerValue, BuiltForm, ComposedQuestion } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import type { DisplayedForm, Holds, WorkedOutQuestion } from './types';
import { workOutQuestion } from './workOutQuestion';

export type DisplayFormOptions = {
  form: BuiltForm;
  /** What was entered, by question key, hidden questions included. Untrusted: on submit it is
   *  whatever the page sent. */
  draft: Readonly<Record<string, unknown>> | null | undefined;
  /** `now` defaults to the current time. */
  checkOptions?: CheckOptions;
};

/** Works out which questions and options show, what is required and what to send. The draft is never
 *  changed, so an answer hidden now is there again when its question comes back. A test that an
 *  answer breaks, such as one of a date that reads text, fails: a draft must not stop the form. */
export const displayForm = ({ form, draft, checkOptions }: DisplayFormOptions): DisplayedForm => {
  const answers: Answers = {};
  let data = form.context;
  const options = { now: new Date(), ...checkOptions };
  const holds: Holds = (condition) =>
    mapTests(condition, (test) => attempt(() => check(test, data, options))[1] === true) === true;

  const questionsByKey = new Map(form.questions.map((question) => [question.key, question]));
  const workedOutByKey = new Map<string, WorkedOutQuestion>();
  for (const key of form.evaluationOrder) {
    const question = questionsByKey.get(key) as ComposedQuestion;
    const workedOut = workOutQuestion(question, draft?.[key], holds);
    workedOutByKey.set(key, workedOut);
    const { status, value } = workedOut;
    if (isUnanswered(value)) {
      // Left out, the server would fill the default in again.
      if (status === 'shown' && !isUnanswered(question.default)) answers[key] = null;
      continue;
    }
    answers[key] = value as AnswerValue;
    data = { ...form.context, ...answersToRecord(answers) };
  }

  const questions = form.questions.map((question) =>
    displayQuestion(question, workedOutByKey.get(question.key) as WorkedOutQuestion, holds),
  );
  const issues = questions.flatMap(({ key, issue }) => (issue ? [{ key, code: issue }] : []));
  return { questions, answers, issues, valid: issues.length === 0 };
};
