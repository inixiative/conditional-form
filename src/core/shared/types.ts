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

/** The id of one of your rows. */
export type Id = string | number;

export type OptionValue = string | number;

/** An option has an `id`, or a `value` in place of one. */
export type IdOrValue =
  | {
      id: Id;
      /** What the option stands for, for you to look up by its `id`. */
      value?: JsonValue;
    }
  | { id?: undefined; value: OptionValue };

export type ComposedOption = IdOrValue & {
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
  /** The model whose rows are the options. It stays on the server. */
  model?: string;
  /** The option to draw the question under. Its conditions already wait for that option. */
  writeInFor?: { question: string; option: OptionValue };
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
export type ServedForm = { questions: readonly ComposedQuestion[] };
