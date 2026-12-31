import { readOwnPath } from '@inixiative/json-rules';
import { set } from 'es-toolkit/compat';
import { isUnanswered } from '../shared/isUnanswered';
import type { ServedForm } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import { holdsFor } from './holdsFor';
import type { DisplayedForm, Holds } from './types';

export type DisplayFormOptions = {
  form: ServedForm;
  /** What was entered, hidden questions included, each where its key says, as in `data`. Untrusted:
   *  on submit it is whatever the page sent. */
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
  const data: DisplayedForm['data'] = {};
  const holds: Holds = (condition) => holdsFor(condition, data, { now });

  const questions = form.questions.map((question) => {
    const { key } = question;
    const displayed = displayQuestion(question, readOwnPath(draft, key), holds);
    const { status, value } = displayed;
    // Left out, the server would fill a default in again.
    const isCleared = status === 'shown' && !isUnanswered(question.default);
    if (!isUnanswered(value)) set(data, key.split('.'), value);
    else if (isCleared) set(data, key.split('.'), null);
    return displayed;
  });
  const issues = questions.flatMap(({ key, issue }) => (issue ? [{ key, code: issue }] : []));
  return { questions, data, issues, valid: issues.length === 0 };
};
