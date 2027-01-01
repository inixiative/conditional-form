import type { Condition } from '@inixiative/json-rules';
import type { Input } from '../shared/inputs';
import type { AnswerValue, ComposedQuestion, Id, OptionPick, OptionValue } from '../shared/types';
import type { ValueType } from '../shared/valueTypes';

export type Option = OptionPick & {
  label: string;
  description?: string | null;
  /** When the option is offered. Absent: always. */
  conditions?: Condition | null;
};

export type Question = {
  id?: Id | null;
  /** The row that puts the question on this form. */
  formQuestionId?: Id | null;
  /** Where the answer goes: `templateId`, or `configuration.rounds` inside an object. Conditions read
   *  the answer by it. */
  key: string;
  /** What the answer is. */
  type: ValueType;
  /** How it is entered. */
  input: Input;
  label: string;
  description?: string | null;
  /** The model whose rows are the options, matched by `id`. Conditions read the row that was picked:
   *  `context:Template.isPro` for `Template`. */
  model?: string | null;
  /** The option this is the write-in for: the `key` of a question above, and what picking the option
   *  answers. It is asked only while the option is picked. */
  writeInFor?: ComposedQuestion['writeInFor'] | null;
  /** When the question applies. Absent: always. */
  conditions?: Condition | null;
  /** When an answer is required; `true` for always. Absent: never. */
  required?: Condition | null;
  /** The answer this form fills in. The question is then not shown, unless `reask` says so. */
  default?: AnswerValue | null;
  /** When to ask even though there is an answer already; `true` for always. Absent: never. */
  reask?: Condition | null;
  /** What can be picked, in order; plain text or a number is its own label. Absent or empty: the
   *  answer is typed in. */
  options?: readonly (Option | OptionValue)[] | null;
};
