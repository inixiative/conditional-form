import type { Condition } from '@inixiative/json-rules';
import type {
  Answers,
  AnswerValue,
  ComposedOption,
  ComposedQuestion,
  ValueByType,
  ValueType,
} from '../shared/types';

/** An option on display: its show condition has done its work. */
export type OfferedOption = ComposedOption & { showWhen?: undefined };

export type IssueCode = 'required' | 'invalidType' | 'invalidRange';

type Status<Value, Shown> =
  | { status: 'hidden'; value: undefined }
  /** One option is left: the question is not drawn, and the option is its answer. */
  | { status: 'automatic'; value: Value }
  | { status: 'shown'; value: Shown };

export type DisplayedOf<Type extends ValueType> = Pick<
  ComposedQuestion,
  'key' | 'input' | 'label' | 'description'
> & {
  type: Type;
  required: boolean;
  issue?: IssueCode;
  /** The options offered now, on a question that has options. */
  options?: readonly OfferedOption[];
} & Status<ValueByType[Type], Type extends 'Boolean' ? boolean : ValueByType[Type] | undefined>;

/** A question on display. Its `type` says what `value` holds. */
export type DisplayedQuestion = { [Type in ValueType]: DisplayedOf<Type> }[ValueType];

export type DisplayedForm = {
  /** Every question of the built form, in display order. Draw the ones that are `shown`. */
  questions: readonly DisplayedQuestion[];
  /** What to send: shown and automatic answers only. */
  answers: Answers;
  issues: readonly { key: string; code: IssueCode }[];
  valid: boolean;
};

/** One question worked out from the draft, before what is required is known. */
export type WorkedOutQuestion = {
  status: DisplayedQuestion['status'];
  value: AnswerValue | undefined;
  options?: readonly OfferedOption[];
  issue?: IssueCode;
};

/** Whether a condition holds for the answers so far. An absent one always does. */
export type Holds = (condition: Condition | undefined) => boolean;
