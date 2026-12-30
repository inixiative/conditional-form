import type { Condition } from '@inixiative/json-rules';
import type { Input } from './inputs';
import type { ValueType } from './valueTypes';

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

type SingleValue = string | number | boolean;

/** An answer. One of a `DateTime` is ISO text, and a range is `[start, end]`, both included. */
export type AnswerValue = SingleValue | readonly SingleValue[];

/** Answers by the key of their question, `configuration.rounds` included as it is written. One that
 *  was filled in and then cleared is `null`. */
export type Answers = Record<string, AnswerValue | null>;

/** The id of one of your rows. */
export type Id = string | number;

export type OptionValue = string | number;

/** Picking an option answers with its `id`. One without an `id` answers with its `value`. */
export type OptionPick =
  | {
      id: Id;
      /** What the option stands for, for you to look up by its `id`. */
      value?: JsonValue;
    }
  | { id?: undefined; value: OptionValue };

export type ComposedOption = OptionPick & {
  label: string;
  description?: string;
  /** When the option is offered; `true` for always. */
  conditions: Condition;
};

export type ComposedQuestion = {
  id?: Id;
  /** The row that puts the question on this form. */
  formQuestionId?: Id;
  key: string;
  type: ValueType;
  input: Input;
  label: string;
  description?: string;
  /** When the question applies; `true` for always. */
  conditions: Condition;
  /** When an answer is required; `false` for never. */
  required: Condition;
  /** The answer the form fills in. The question is then not shown, unless `reask` says so. */
  default?: AnswerValue;
  /** When to ask even though there is an answer already; `false` for never. */
  reask: Condition;
  options?: readonly ComposedOption[];
};

/** One person's form, as plain JSON for a browser. */
export type BuiltForm = {
  /** In display order. */
  questions: readonly ComposedQuestion[];
  /** The order the questions are worked out in, which can differ from the one they show in. */
  evaluationOrder: readonly string[];
  /** The context values that answers are compared with, and no others. */
  context: Readonly<Record<string, unknown>>;
};
