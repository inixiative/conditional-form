import type {
  Answers,
  AnswerValue,
  FormQuestion,
  QuestionOption,
  ValueByType,
  ValueType,
} from '../shared/types';

/** What the person entered, by question key, hidden questions included. `null` is an answer they
 *  cleared, and a range may have one end still to fill. */
export type FormDraft = Record<
  string,
  AnswerValue | readonly [AnswerValue | null, AnswerValue | null] | null | undefined
>;

export type QuestionIssue = { key: string; code: 'required' | 'invalidType' | 'invalidRange' };

/** An option on display: its show condition has done its work. */
export type OfferedOption = QuestionOption & { showWhen?: undefined };

type Hidden = { status: 'hidden'; shown: false; value: undefined };
type Shown<Value> = { status: 'shown'; shown: true; value: Value };
/** One option is left: the question is not drawn, and the option is its answer. */
type Automatic<Value> = { status: 'automatic'; shown: false; value: Value };

export type DisplayedOf<Type extends ValueType> = Pick<
  FormQuestion,
  'key' | 'input' | 'label' | 'description'
> & {
  type: Type;
  required: boolean;
  valid: boolean;
  issues: readonly QuestionIssue[];
  /** The options offered now, on a question that has options. */
  options?: readonly OfferedOption[];
} & (
    | Hidden
    | Automatic<ValueByType[Type]>
    | Shown<Type extends 'Boolean' ? boolean : ValueByType[Type] | undefined>
  );

/** A question on display. Its `type` says what `value` holds. */
export type DisplayedQuestion = { [Type in ValueType]: DisplayedOf<Type> }[ValueType];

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
  problem?: Exclude<QuestionIssue['code'], 'required'>;
};

export type Holds = (condition: FormQuestion['showWhen']) => boolean;
