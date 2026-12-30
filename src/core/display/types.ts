import type { Condition } from '@inixiative/json-rules';
import type {
  Answers,
  AnswerValue,
  ComposedOption,
  ComposedQuestion,
  OptionPick,
} from '../shared/types';

/** An option on display: its show condition has done its work. */
export type OfferedOption = OptionPick & Pick<ComposedOption, 'label' | 'description'>;

export type IssueCode = 'required' | 'invalidType' | 'invalidRange';

/** One question worked out from the draft, before what is required is known. */
export type WorkedOutQuestion = {
  /** `automatic`: one option is left, so the question is not drawn and the option is its answer. */
  status: 'hidden' | 'automatic' | 'shown';
  value: AnswerValue | undefined;
  /** The options offered now, on a question that has options. */
  options?: readonly OfferedOption[];
  issue?: IssueCode;
};

/** A question on display. */
export type DisplayedQuestion = Omit<ComposedQuestion, 'showWhen' | 'requiredWhen' | 'options'> &
  WorkedOutQuestion & { required: boolean };

export type DisplayedForm = {
  /** Every question of the built form, in display order. Draw the ones that are `shown`. */
  questions: readonly DisplayedQuestion[];
  /** What to send: shown and automatic answers only. */
  answers: Answers;
  issues: readonly { key: string; code: IssueCode }[];
  valid: boolean;
};

/** Whether a condition holds for the answers so far. */
export type Holds = (condition: Condition) => boolean;
