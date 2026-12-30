import type { Condition } from '@inixiative/json-rules';

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

/** What each type's answer is. A `Date` is `YYYY-MM-DD`, a `DateTime` is ISO with its offset, and a
 *  range is `[start, end]`, both ends included. */
export type ValueByType = {
  String: string;
  Boolean: boolean;
  Int: number;
  Decimal: number;
  Date: string;
  DateTime: string;
  Json: JsonValue;
  'String[]': readonly string[];
  'Int[]': readonly number[];
  IntRange: readonly [number, number];
  DecimalRange: readonly [number, number];
  DateRange: readonly [string, string];
  DateTimeRange: readonly [string, string];
};

export type ValueType = keyof ValueByType;
export type AnswerValue = ValueByType[ValueType];

/** Answers by the key of their question, `configuration.rounds` included as it is written. */
export type Answers = Record<string, AnswerValue>;

export type OptionValue = string | number;

/** Picking an option answers with its `id`. One without an `id` answers with its `value`. */
export type QuestionOption = {
  label: string;
  description?: string;
  /** When the option is offered. Absent: always. */
  showWhen?: Condition;
} & (
  | {
      id: OptionValue;
      /** What the option stands for, for you to look up by its `id`. */
      value?: JsonValue;
    }
  | { id?: undefined; value: OptionValue }
);

export type BuiltInInput =
  | 'text'
  | 'textarea'
  | 'email'
  | 'number'
  | 'slider'
  | 'checkbox'
  | 'toggle'
  | 'date'
  | 'dateTime'
  | 'tags'
  | 'radio'
  | 'select'
  | 'checkboxes'
  | 'multiSelect'
  | 'numberRange'
  | 'dateRange'
  | 'dateTimeRange';

export type FormQuestion = {
  /** Where the answer goes: `templateId`, or `configuration.rounds` inside an object. */
  key: string;
  /** What the answer is. */
  type: ValueType;
  /** How it is entered: one that suits the type, or one of the form's `customInputs`. */
  input: BuiltInInput | (string & {});
  label: string;
  description?: string;
  /** When the question applies. Absent: always. */
  showWhen?: Condition;
  /** When an answer is required; `true` for always. Absent: never. */
  requiredWhen?: Condition;
  /** What can be picked: one for `String`, several for `String[]`. */
  options?: readonly QuestionOption[];
  /** Adds an option `other`, and a required text question at `<key>Other` for when it is picked. */
  other?: boolean;
};

/** What `buildForm` makes and `displayForm` reads: one person's form. Plain JSON. */
export type BuiltForm = {
  id: string;
  /** In display order. */
  questions: readonly FormQuestion[];
  /** The order the questions are worked out in, which can differ from the one they show in. */
  evaluationOrder: readonly string[];
  /** The context values that answers are compared with, and no others. */
  context: Record<string, unknown>;
};
