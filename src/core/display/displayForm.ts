import type { CheckOptions } from '@inixiative/json-rules';
import { keyBy } from 'es-toolkit';
import { ANSWERS } from '../shared/constants';
import { passes } from '../shared/passes';
import type { Answers, BuiltForm, FormQuestion } from '../shared/types';
import { displayQuestion } from './displayQuestion';
import { isEmptyList } from './isEmptyList';
import { toAnswerRows } from './toAnswerRows';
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
  const rows: object[] = [];
  const holds: Holds = (condition) => passes(condition, { [ANSWERS]: rows }, checkOptions);

  const questionsById = keyBy(form.questions, ({ questionId }) => questionId);
  const workedOutById = new Map<string, WorkedOutQuestion>();
  for (const questionId of form.evaluationOrder) {
    const entered = Object.hasOwn(draft, questionId) ? draft[questionId] : undefined;
    const workedOut = workOutQuestion(questionsById[questionId] as FormQuestion, entered, holds);
    workedOutById.set(questionId, workedOut);
    rows.push(...toAnswerRows(form.questionPath, questionId, workedOut.value));
  }

  const questions = form.questions.map((question) =>
    displayQuestion(question, workedOutById.get(question.questionId) as WorkedOutQuestion, holds),
  );
  const answers: Answers = {};
  for (const { questionId, value } of questions)
    if (value !== undefined && !isEmptyList(value)) answers[questionId] = value;
  const issues = questions.flatMap((question) => question.issues);
  return { questions, answers, valid: issues.length === 0, issues };
};
