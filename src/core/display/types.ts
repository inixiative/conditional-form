import type { Answers, AnswerValue, QuestionBase, QuestionOption } from '../shared/types';

/** What the person entered, hidden questions included. `null` is an answer they cleared. */
export type FormDraft = Record<string, AnswerValue | null | undefined>;

export type QuestionIssue = { questionId: string; code: 'required' | 'invalidType' };

/** An option on display: its show condition has done its work. */
export type OfferedOption = Omit<QuestionOption, 'showWhen'>;

type DisplayedBase = Pick<QuestionBase, 'questionId' | 'label' | 'description'> & {
  required: boolean;
  valid: boolean;
  issues: readonly QuestionIssue[];
};

type Hidden = { status: 'hidden'; shown: false; value: undefined };
type Shown<Value> = { status: 'shown'; shown: true; value: Value };
/** One option is left: the question is not drawn, and the option is its answer. */
type Automatic = { status: 'automatic'; shown: false; value: string };

export type DisplayedBoolean = DisplayedBase & { kind: 'boolean' } & (Hidden | Shown<boolean>);
export type DisplayedText = DisplayedBase & { kind: 'text' } & (Hidden | Shown<string | undefined>);
export type DisplayedNumber = DisplayedBase & { kind: 'number' } & (
    | Hidden
    | Shown<number | undefined>
  );
export type DisplayedDate = DisplayedBase & { kind: 'date' } & (Hidden | Shown<string | undefined>);
export type DisplayedChoice = DisplayedBase & {
  kind: 'choice';
  options: readonly OfferedOption[];
} & (Hidden | Automatic | Shown<string | undefined>);
export type DisplayedMultiChoice = DisplayedBase & {
  kind: 'multiChoice';
  options: readonly OfferedOption[];
} & (Hidden | Shown<readonly string[]>);

export type DisplayedQuestion =
  | DisplayedBoolean
  | DisplayedText
  | DisplayedNumber
  | DisplayedDate
  | DisplayedChoice
  | DisplayedMultiChoice;

export type DisplayedForm<Question = DisplayedQuestion> = {
  /** Every question of the built form, in display order. */
  questions: readonly Question[];
  /** What to send: shown and automatic answers only. */
  answers: Answers;
  valid: boolean;
  issues: readonly QuestionIssue[];
};

/** One question worked out from the draft, before what is required is known. */
export type WorkedOutQuestion = {
  status: DisplayedQuestion['status'];
  value: AnswerValue | undefined;
  options?: readonly OfferedOption[];
  invalidType?: boolean;
};

export type Holds = (condition: QuestionBase['showWhen']) => boolean;
