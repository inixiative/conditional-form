import type { Condition } from '@inixiative/json-rules';
import type { FormQuestion, ValueType } from '../shared/types';

/** A form as authored, the same for everyone. */
export type FormDefinition = {
  id: string;
  /** In display order. */
  questions: readonly FormQuestion[];
  /** Inputs your renderer adds, and the types each can enter: `{ currency: ['Decimal'] }`. */
  customInputs?: Readonly<Record<string, readonly ValueType[]>>;
};

/** What conditions read beside the answers, by `map:Model` (`actor:User`). */
export type FormContext = Record<string, unknown>;

export type FormDefinitionIssue = {
  code:
    | 'duplicateKey'
    | 'duplicateOption'
    | 'invalidQuestion'
    | 'invalidCondition'
    | 'unknownQuestion'
    | 'unknownOption'
    | 'cycle';
  key: string;
  option?: string | number;
  message: string;
};

/** A condition and where in the form it sits. */
export type PlacedCondition = {
  key: string;
  option?: string | number;
  condition: Condition;
  /** Whether it can change the question's answer. `requiredWhen` can't. */
  decidesAnswer: boolean;
};

export type QuestionsByKey = ReadonlyMap<string, FormQuestion>;

/** A question a test reads, and what it reads inside its answer (`['0']` for a range's start). */
export type QuestionRead = { question: FormQuestion; inside: readonly string[] };

export type TestReads = {
  questions: QuestionRead[];
  contextPaths: string[];
  /** Paths that lead to no question of the form. */
  unknownPaths: string[];
};
