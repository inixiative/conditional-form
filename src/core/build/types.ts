import type { Condition } from '@inixiative/json-rules';
import type { ComposedQuestion, OptionPick, ValueType } from '../shared/types';

/** An option as authored. It knows nothing about any form. */
export type QuestionOption = OptionPick & {
  label: string;
  description?: string | null;
  /** When the option is offered. Absent: always. */
  showWhen?: Condition | null;
};

/** A question as authored, for any number of forms to use. */
export type Question = {
  /** Where the answer goes: `templateId`, or `configuration.rounds` inside an object. Conditions read
   *  the answer by it. */
  key: string;
  /** What the answer is. */
  type: ValueType;
  /** How it is entered. Your renderer decides what each name draws. */
  input: string;
  label: string;
  description?: string | null;
  /** What can be picked. Absent or empty: the answer is typed in. */
  options?: readonly QuestionOption[] | null;
  /** When the question applies. Absent: always. */
  showWhen?: Condition | null;
};

/** An option one form offers. */
export type FormOption = {
  option: QuestionOption;
  /** One more condition, in this form only. */
  showWhen?: Condition | null;
};

/** A question one form asks. */
export type FormQuestion = {
  question: Question;
  /** The options this form offers, in order. Absent or empty: all the question has. */
  options?: readonly FormOption[] | null;
  /** Replaces the question's own, in this form only. */
  description?: string | null;
  /** One more condition, in this form only. */
  showWhen?: Condition | null;
  /** When an answer is required; `true` for always. Absent: never. */
  requiredWhen?: Condition | null;
};

export type Form = {
  id: string;
  /** In display order. */
  questions: readonly FormQuestion[];
};

/** A form with each question put together. The same for everyone. */
export type ComposedForm = { id: string; questions: readonly ComposedQuestion[] };
