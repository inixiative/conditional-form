import type { CheckOptions, Condition, ConditionNode } from '@inixiative/json-rules';
import { ANSWERS } from '../shared/constants';
import { passes } from '../shared/passes';
import { listQuestionIds } from './listQuestionIds';
import { readsAnswers } from './readsAnswers';
import type { FormContext } from './types';

type ApplyContextToTestOptions = {
  test: ConditionNode;
  context: FormContext;
  /** Questions already left out of the form: they will never have an answer. */
  ruledOut: ReadonlySet<string>;
  questionPath: string;
  checkOptions?: CheckOptions;
};

/** The result of a test that can be decided now, or the test itself when it waits on an answer. */
export const applyContextToTest = ({
  test,
  context,
  ruledOut,
  questionPath,
  checkOptions,
}: ApplyContextToTestOptions): Condition => {
  const condition = test as Condition;
  if (!readsAnswers(test)) return passes(condition, context, checkOptions);
  const neverAnswered = listQuestionIds(test, questionPath)?.every((id) => ruledOut.has(id));
  return neverAnswered ? passes(condition, { [ANSWERS]: [] }, checkOptions) : condition;
};
