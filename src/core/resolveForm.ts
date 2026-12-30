import { type Condition, check, pathSegments } from '@inixiative/json-rules';
import { keyBy } from 'es-toolkit';
import { ANSWERS } from './questionReads';
import type {
  Answers,
  AnswerValue,
  ChoiceQuestion,
  FormQuestion,
  OfferedOption,
  QuestionIssue,
  ResolvedForm,
  ResolvedQuestion,
  ResolveFormOptions,
  ScalarQuestion,
} from './types';

type Holds = (condition: Condition | undefined) => boolean;
type Settled = {
  status: ResolvedQuestion['status'];
  value: AnswerValue | undefined;
  options?: readonly OfferedOption[];
  invalidType?: boolean;
};

const HIDDEN: Settled = { status: 'hidden', value: undefined };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const isDate = (value: unknown): value is string =>
  typeof value === 'string' &&
  ISO_DATE.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().startsWith(value);

const isOfKind: Record<ScalarQuestion['kind'], (value: unknown) => value is AnswerValue> = {
  boolean: (value): value is boolean => typeof value === 'boolean',
  text: (value): value is string => typeof value === 'string',
  number: (value): value is number => typeof value === 'number' && Number.isFinite(value),
  date: isDate,
};

const isBlank = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

const settleScalar = ({ kind }: ScalarQuestion, entered: unknown): Settled => {
  const untouched = kind === 'boolean' ? false : undefined;
  if (isBlank(entered)) return { status: 'shown', value: untouched };
  if (!isOfKind[kind](entered)) return { status: 'shown', value: untouched, invalidType: true };
  return { status: 'shown', value: entered };
};

const settleChoice = (question: ChoiceQuestion, entered: unknown, holds: Holds): Settled => {
  const options = question.options
    .filter(({ showWhen }) => holds(showWhen))
    .map(({ showWhen: _, ...option }): OfferedOption => option);
  const [only] = options;
  if (!only) return { ...HIDDEN, options };

  if (question.kind === 'multiChoice') {
    const picked = new Set(Array.isArray(entered) ? entered : []);
    const value = options.map(({ optionId }) => optionId).filter((id) => picked.has(id));
    return { status: 'shown', value, options };
  }
  if (options.length === 1) return { status: 'automatic', value: only.optionId, options };
  const value = options.find(({ optionId }) => optionId === entered)?.optionId;
  return { status: 'shown', value, options };
};

const settle = (question: FormQuestion, entered: unknown, holds: Holds): Settled => {
  const applies = holds(question.showWhen);
  if (!('options' in question)) return applies ? settleScalar(question, entered) : HIDDEN;
  return applies ? settleChoice(question, entered, holds) : { ...HIDDEN, options: [] };
};

const isUnanswered = (value: AnswerValue | undefined): boolean =>
  value === undefined || value === false || (Array.isArray(value) && value.length === 0);

const answerRows = (questionPath: string, questionId: string, value: AnswerValue) => {
  const named = pathSegments(questionPath).reduceRight<unknown>(
    (inner, key) => ({ [key]: inner }),
    questionId,
  ) as object;
  const values = Array.isArray(value) ? value : [value];
  return values.map((each) => ({ ...named, value: each }));
};

/** Works out which questions and options show, what is required and what to send. Pure: the draft
 *  is never changed, so an answer hidden now is there again when its question comes back. The page
 *  and the server call this same function. */
export const resolveForm = ({
  form,
  draft,
  context = {},
  checkOptions,
}: ResolveFormOptions): ResolvedForm => {
  const rows: object[] = [];
  const record = { ...context, [ANSWERS]: rows };
  const holds: Holds = (condition) =>
    condition === undefined || check(condition, record, checkOptions) === true;

  const questionsById = keyBy(form.questions, ({ questionId }) => questionId);
  const settledById = new Map<string, Settled>();
  for (const questionId of form.evaluationOrder) {
    const question = questionsById[questionId] as FormQuestion;
    const entered = Object.hasOwn(draft, questionId) ? draft[questionId] : undefined;
    const settled = settle(question, entered, holds);
    settledById.set(questionId, settled);
    if (settled.value !== undefined)
      rows.push(...answerRows(form.questionPath, questionId, settled.value));
  }

  const answers: Answers = {};
  const questions = form.questions.map((question) => {
    const { questionId, kind, label, description, requiredWhen } = question;
    const { invalidType, ...settled } = settledById.get(questionId) as Settled;
    const { status, value } = settled;
    const shown = status === 'shown';
    const required = shown && requiredWhen !== undefined && holds(requiredWhen);
    const issues: QuestionIssue[] = [];
    if (invalidType) issues.push({ questionId, code: 'invalidType' });
    else if (required && isUnanswered(value)) issues.push({ questionId, code: 'required' });
    if (value !== undefined && !(Array.isArray(value) && value.length === 0))
      answers[questionId] = value;
    return {
      ...settled,
      questionId,
      kind,
      label,
      ...(description !== undefined && { description }),
      shown,
      required,
      valid: issues.length === 0,
      issues,
    } as ResolvedQuestion;
  });

  const issues = questions.flatMap((question) => question.issues);
  return { questions, answers, valid: issues.length === 0, issues };
};
