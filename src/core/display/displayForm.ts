import { answersToRecord } from '../shared/answersToRecord';
import { holdsFor } from '../shared/holdsFor';
import { isUnanswered } from '../shared/isUnanswered';
import type { Answers, AnswerValue, BuiltForm, ComposedQuestion } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import type { DisplayedForm, Holds, WorkedOutQuestion } from './types';
import { workOutQuestion } from './workOutQuestion';

export type DisplayFormOptions = {
  form: BuiltForm;
  /** What was entered, by question key, hidden questions included. Untrusted: on submit it is
   *  whatever the page sent. */
  draft: Readonly<Record<string, unknown>> | null | undefined;
  /** Defaults to the current time. */
  now?: Date;
};

/** Works out which questions and options show, what is required and what to send. The draft is never
 *  changed, so an answer hidden now is there again when its question comes back. */
export const displayForm = ({
  form,
  draft,
  now = new Date(),
}: DisplayFormOptions): DisplayedForm => {
  const answers: Answers = {};
  let record: Record<string, unknown> = {};
  const holds: Holds = (condition) => holdsFor(condition, record, { now });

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
    record = answersToRecord(answers);
  }

  const questions = form.questions.map((question) =>
    displayQuestion(question, workedOutByKey.get(question.key) as WorkedOutQuestion, holds),
  );
  const issues = questions.flatMap(({ key, issue }) => (issue ? [{ key, code: issue }] : []));
  return { questions, answers, issues, valid: issues.length === 0 };
};
