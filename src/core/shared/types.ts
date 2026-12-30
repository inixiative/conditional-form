import type { Condition } from '@inixiative/json-rules';

export type QuestionOption = {
  optionId: string;
  label: string;
  description?: string;
  /** When the option is offered. Absent: always. */
  showWhen?: Condition;
};

export type QuestionBase = {
  questionId: string;
  label: string;
  description?: string;
  /** When the question applies. Absent: always. */
  showWhen?: Condition;
  /** When an answer is required; `true` for always. Absent: never. */
  requiredWhen?: Condition;
};

export type ScalarQuestion = QuestionBase & { kind: 'boolean' | 'text' | 'number' | 'date' };
export type ChoiceQuestion = QuestionBase & {
  kind: 'choice' | 'multiChoice';
  options: readonly QuestionOption[];
};
export type FormQuestion = ScalarQuestion | ChoiceQuestion;

/** What `buildForm` makes and `displayForm` reads: one person's form. Plain JSON, and safe to send
 *  to their browser. */
export type BuiltForm = {
  id: string;
  /** In display order. */
  questions: readonly FormQuestion[];
  questionPath: string;
  /** The order the questions are worked out in, which can differ from the one they show in. */
  evaluationOrder: readonly string[];
};

export type AnswerValue = string | number | boolean | readonly string[];
export type Answers = Record<string, AnswerValue>;
