import { type CheckOptions, check } from '@inixiative/json-rules';
import { answersToRecord } from '../shared/answersToRecord';
import type { Answers, AnswerValue, BuiltForm, ComposedQuestion } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import { isUnanswered } from './isUnanswered';
import type { DisplayedForm, Holds, WorkedOutQuestion } from './types';
import { workOutQuestion } from './workOutQuestion';

export type DisplayFormOptions = {
  form: BuiltForm;
  /** What was entered, by question key, hidden questions included. Untrusted: on submit it is
   *  whatever the page sent. */
  draft: Readonly<Record<string, unknown>>;
  /** `now` defaults to the current time. */
  checkOptions?: CheckOptions;
};

/** Works out which questions and options show, what is required and what to send. The draft is never
 *  changed, so an answer hidden now is there again when its question comes back. A condition that an
 *  answer breaks, such as text where it reads a date, doesn't hold: a draft must not stop the form. */
export const displayForm = ({ form, draft, checkOptions }: DisplayFormOptions): DisplayedForm => {
  const answers: Answers = {};
  let data = form.context;
  const options = { now: new Date(), ...checkOptions };
  const holds: Holds = (condition) => {
    if (condition === undefined) return true;
    try {
      return check(condition, data, options) === true;
    } catch {
      return false;
    }
  };

  const questionsByKey = new Map(form.questions.map((question) => [question.key, question]));
  const workedOutByKey = new Map<string, WorkedOutQuestion>();
  for (const key of form.evaluationOrder) {
    const question = questionsByKey.get(key) as ComposedQuestion;
    const entered = Object.hasOwn(draft, key) ? draft[key] : undefined;
    const workedOut = workOutQuestion(question, entered, holds);
    workedOutByKey.set(key, workedOut);
    if (isUnanswered(question.type, workedOut.value)) continue;
    answers[key] = workedOut.value as AnswerValue;
    data = { ...form.context, ...answersToRecord(answers) };
  }

  const questions = form.questions.map((question) =>
    displayQuestion(question, workedOutByKey.get(question.key) as WorkedOutQuestion, holds),
  );
  const issues = questions.flatMap(({ key, issue }) => (issue ? [{ key, code: issue }] : []));
  return { questions, answers, issues, valid: issues.length === 0 };
};
