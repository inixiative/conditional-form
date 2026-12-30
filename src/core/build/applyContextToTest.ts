import type { CheckOptions, Condition, ConditionNode } from '@inixiative/json-rules';
import { passes } from '../shared/passes';
import { listReads } from './listReads';
import type { FormContext, QuestionsByKey } from './types';

type ApplyContextToTestOptions = {
  test: ConditionNode;
  context: FormContext;
  /** Questions already left out of the form: they will never have an answer. */
  ruledOut: ReadonlySet<string>;
  questionsByKey: QuestionsByKey;
  checkOptions?: CheckOptions;
};

/** The result of a test that can be decided now, or the test itself when it waits on an answer. */
export const applyContextToTest = ({
  test,
  context,
  ruledOut,
  questionsByKey,
  checkOptions,
}: ApplyContextToTestOptions): Condition => {
  const condition = test as Condition;
  const { questions } = listReads(condition, questionsByKey);
  const waits = questions.some(({ question }) => !ruledOut.has(question.key));
  return waits ? condition : passes(condition, context, checkOptions);
};
