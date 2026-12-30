import type { CheckOptions } from '@inixiative/json-rules';
import { keyBy } from 'es-toolkit';
import { answersToRecord } from '../shared/answersToRecord';
import { passes } from '../shared/passes';
import type { Answers, BuiltForm, FormQuestion } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import { isEmptyList } from './isEmptyList';
import type { DisplayedForm, Holds, WorkedOutQuestion } from './types';
import { workOutQuestion } from './workOutQuestion';

export type DisplayFormOptions = {
  form: BuiltForm;
  /** Untrusted: a page's draft, or the answers a submit carries. */
  draft: Readonly<Record<string, unknown>>;
  checkOptions?: CheckOptions;
};

/** Works out which questions and options show, what is required and what to send. The draft is never
 *  changed, so an answer hidden now is there again when its question comes back. The page calls it on
 *  every change, and the server once more on submit. */
export const displayForm = ({ form, draft, checkOptions }: DisplayFormOptions): DisplayedForm => {
  const answers: Answers = {};
  let data: Record<string, unknown> = form.context;
  const holds: Holds = (condition) => passes(condition, data, checkOptions);

  const questionsByKey = keyBy(form.questions, ({ key }) => key);
  const workedOutByKey = new Map<string, WorkedOutQuestion>();
  for (const key of form.evaluationOrder) {
    const entered = Object.hasOwn(draft, key) ? draft[key] : undefined;
    const workedOut = workOutQuestion(questionsByKey[key] as FormQuestion, entered, holds);
    workedOutByKey.set(key, workedOut);
    if (workedOut.value === undefined || isEmptyList(workedOut.value)) continue;
    answers[key] = workedOut.value;
    data = { ...form.context, ...answersToRecord(answers) };
  }

  const questions = form.questions.map((question) =>
    displayQuestion(question, workedOutByKey.get(question.key) as WorkedOutQuestion, holds),
  );
  const issues = questions.flatMap((question) => question.issues);
  return { questions, answers, valid: issues.length === 0, issues };
};
