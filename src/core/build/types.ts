import type { Condition } from '@inixiative/json-rules';
import type { FormQuestion } from '../shared/types';

/** A form as authored, the same for everyone. */
export type FormDefinition = {
  id: string;
  /** In display order. */
  questions: readonly FormQuestion[];
  /** Where an answer row carries its question's id. Default `question.id`. */
  questionPath?: string;
};

/** What conditions read beside the answers, by root name (`actor:User`). */
export type FormContext = Record<string, unknown>;

export type FormDefinitionIssue = {
  code: 'duplicateId' | 'invalidCondition' | 'unknownQuestion' | 'cycle';
  questionId: string;
  optionId?: string;
  message: string;
};

/** A condition and where in the form it sits. */
export type PlacedCondition = {
  questionId: string;
  optionId?: string;
  condition: Condition;
  /** Whether it can change the question's answer. `requiredWhen` can't. */
  decidesAnswer: boolean;
};

export type QuestionReads = {
  questionIds: string[];
  /** Those whose answer is compared as a date. */
  dateQuestionIds: string[];
};
