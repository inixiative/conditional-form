import type { CheckOptions, Condition } from '@inixiative/json-rules';

export type QuestionOption = {
  optionId: string;
  label: string;
  description?: string;
  /** When the option is offered. Absent: always. */
  showWhen?: Condition;
};

type QuestionBase = {
  questionId: string;
  label: string;
  description?: string;
  /** When the question applies. Absent: always. */
  showWhen?: Condition;
  /** When an answer is required; `true` for always. Absent: never. */
  requiredWhen?: Condition;
};

export type ScalarQuestionKind = 'boolean' | 'text' | 'number' | 'date';
export type ChoiceQuestionKind = 'choice' | 'multiChoice';

export type ScalarQuestion = QuestionBase & { kind: ScalarQuestionKind };
export type ChoiceQuestion = QuestionBase & {
  kind: ChoiceQuestionKind;
  options: readonly QuestionOption[];
};
export type FormQuestion = ScalarQuestion | ChoiceQuestion;

/** A form as authored: its questions in display order. */
export type FormDefinition = {
  id: string;
  questions: readonly FormQuestion[];
  /** Where an answer row carries its question's id. Default `question.id`. */
  questionPath?: string;
};

/** A checked form and the order its questions are worked out in. Plain JSON. */
export type CompiledForm = {
  id: string;
  questions: readonly FormQuestion[];
  questionPath: string;
  evaluationOrder: readonly string[];
};

export type AnswerValue = string | number | boolean | readonly string[];
export type Answers = Record<string, AnswerValue>;
/** What the person entered, hidden questions included. `null` is an answer they cleared. */
export type FormDraft = Record<string, AnswerValue | null | undefined>;

/** What conditions read beside the answers, by root name (`actor:User`). */
export type FormContext = Record<string, unknown>;

export type ResolveFormOptions = {
  form: CompiledForm;
  /** Untrusted: a page's draft, or the answers a submit carries. */
  draft: Readonly<Record<string, unknown>>;
  context?: FormContext;
  checkOptions?: CheckOptions;
};

export type QuestionIssue = { questionId: string; code: 'required' | 'invalidType' };

type ResolvedBase = Pick<QuestionBase, 'questionId' | 'label' | 'description'> & {
  required: boolean;
  valid: boolean;
  issues: readonly QuestionIssue[];
};

type Hidden = { status: 'hidden'; shown: false; value: undefined };
type Shown<Value> = { status: 'shown'; shown: true; value: Value };
/** One option is left: the question is not drawn, and the option is its answer. */
type Automatic = { status: 'automatic'; shown: false; value: string };

export type OfferedOption = Omit<QuestionOption, 'showWhen'>;

export type ResolvedBoolean = ResolvedBase & { kind: 'boolean' } & (Hidden | Shown<boolean>);
export type ResolvedText = ResolvedBase & { kind: 'text' } & (Hidden | Shown<string | undefined>);
export type ResolvedNumber = ResolvedBase & { kind: 'number' } & (
    | Hidden
    | Shown<number | undefined>
  );
export type ResolvedDate = ResolvedBase & { kind: 'date' } & (Hidden | Shown<string | undefined>);
export type ResolvedChoice = ResolvedBase & {
  kind: 'choice';
  options: readonly OfferedOption[];
} & (Hidden | Automatic | Shown<string | undefined>);
export type ResolvedMultiChoice = ResolvedBase & {
  kind: 'multiChoice';
  options: readonly OfferedOption[];
} & (Hidden | Shown<readonly string[]>);

export type ResolvedQuestion =
  | ResolvedBoolean
  | ResolvedText
  | ResolvedNumber
  | ResolvedDate
  | ResolvedChoice
  | ResolvedMultiChoice;

export type ResolvedForm<Question = ResolvedQuestion> = {
  /** Every question, in display order. */
  questions: readonly Question[];
  /** What to send: shown and automatic answers only. */
  answers: Answers;
  valid: boolean;
  issues: readonly QuestionIssue[];
};
