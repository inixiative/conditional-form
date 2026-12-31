import type { Condition } from '@inixiative/json-rules';
import type {
  Answers,
  AnswerValue,
  ComposedOption,
  ComposedQuestion,
  OptionPick,
} from '../shared/types';

/** An option on display: its conditions have done their work. */
export type DisplayedOption = OptionPick & Pick<ComposedOption, 'label' | 'description'>;

export type IssueCode = 'required' | 'invalidType' | 'invalidRange';

/** One question worked out from the draft, before what is required or asked again is known. */
export type WorkedOutQuestion = {
  /** `automatic`: the question is not drawn, and the one option left or its default is the answer. */
  status: 'hidden' | 'automatic' | 'shown';
  value: AnswerValue | undefined;
  /** The options offered now, on a question that has options. */
  options?: readonly DisplayedOption[];
  issue?: IssueCode;
};

/** A question on display. */
export type DisplayedQuestion = Omit<
  ComposedQuestion,
  'conditions' | 'required' | 'default' | 'reask' | 'options'
> &
  WorkedOutQuestion & { required: boolean };

export type DisplayedForm = {
  /** Every question of the built form, in display order. Draw the ones that are `shown`. */
  questions: readonly DisplayedQuestion[];
  /** What to send: shown and automatic answers only. `null` is a default that was cleared. */
  answers: Answers;
  issues: readonly { key: string; code: IssueCode }[];
  valid: boolean;
};

/** Whether a condition holds for the answers so far. */
export type Holds = (condition: Condition) => boolean;
