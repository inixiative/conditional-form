import { set } from 'es-toolkit/compat';
import { isUnanswered } from '../shared/isUnanswered';
import type { Answers, BuiltForm } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import { holdsFor } from './holdsFor';
import type { DisplayedForm, Holds } from './types';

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
  const record: Record<string, unknown> = {};
  const holds: Holds = (condition) => holdsFor(condition, record, { now });

  const questions = form.questions.map((question) => {
    const { key } = question;
    const displayed = displayQuestion(question, draft?.[key], holds);
    const { status, value } = displayed;
    if (!isUnanswered(value)) {
      answers[key] = value;
      set(record, key.split('.'), value);
    } else if (status === 'shown' && !isUnanswered(question.default)) {
      // Left out, the server would fill the default in again.
      answers[key] = null;
    }
    return displayed;
  });
  const issues = questions.flatMap(({ key, issue }) => (issue ? [{ key, code: issue }] : []));
  return { questions, answers, issues, valid: issues.length === 0 };
};
