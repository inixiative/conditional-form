import type { CheckOptions, Condition } from '@inixiative/json-rules';
import type { BuiltForm, FormQuestion } from '../shared/types';
import { applyContextToTest } from './applyContextToTest';
import { keepQuestion } from './keepQuestion';
import { mapLeaves } from './mapLeaves';
import { pickComparedContext } from './pickComparedContext';
import type { FormContext } from './types';

type ApplyContextOptions = Omit<BuiltForm, 'context'> & {
  context: FormContext;
  checkOptions?: CheckOptions;
};

export const applyContext = ({
  id,
  questions: asked,
  evaluationOrder: order,
  context,
  checkOptions,
}: ApplyContextOptions): BuiltForm => {
  const questionsByKey = new Map(asked.map((question) => [question.key, question]));
  const ruledOut = new Set<string>();
  const apply = (condition: Condition) =>
    mapLeaves(condition, (test) =>
      applyContextToTest({ test, context, ruledOut, questionsByKey, checkOptions }),
    );

  const keptByKey = new Map<string, FormQuestion>();
  for (const key of order) {
    const question = keepQuestion(questionsByKey.get(key) as FormQuestion, apply);
    if (question) keptByKey.set(key, question);
    else ruledOut.add(key);
  }

  const questions = asked.flatMap(({ key }): FormQuestion[] => {
    const question = keptByKey.get(key);
    if (!question) return [];
    if (question.requiredWhen === undefined) return [question];
    return [{ ...question, requiredWhen: apply(question.requiredWhen) }];
  });
  return {
    id,
    questions,
    evaluationOrder: order.filter((key) => keptByKey.has(key)),
    context: pickComparedContext(questions, context),
  };
};
