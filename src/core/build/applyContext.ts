import type { CheckOptions, Condition } from '@inixiative/json-rules';
import { keyBy } from 'es-toolkit';
import type { BuiltForm, FormQuestion } from '../shared/types';
import { applyContextToTest } from './applyContextToTest';
import { keepQuestion } from './keepQuestion';
import { mapLeaves } from './mapLeaves';
import type { FormContext } from './types';

type ApplyContextOptions = { form: BuiltForm; context: FormContext; checkOptions?: CheckOptions };

export const applyContext = ({ form, context, checkOptions }: ApplyContextOptions): BuiltForm => {
  const { questionPath } = form;
  const ruledOut = new Set<string>();
  const apply = (condition: Condition) =>
    mapLeaves(condition, (test) =>
      applyContextToTest({ test, context, ruledOut, questionPath, checkOptions }),
    );

  const questionsById = keyBy(form.questions, ({ questionId }) => questionId);
  const keptById = new Map<string, FormQuestion>();
  for (const questionId of form.evaluationOrder) {
    const question = keepQuestion(questionsById[questionId] as FormQuestion, apply);
    if (question) keptById.set(questionId, question);
    else ruledOut.add(questionId);
  }

  const questions = form.questions.flatMap(({ questionId }): FormQuestion[] => {
    const question = keptById.get(questionId);
    if (!question) return [];
    if (question.requiredWhen === undefined) return [question];
    return [{ ...question, requiredWhen: apply(question.requiredWhen) }];
  });
  const evaluationOrder = form.evaluationOrder.filter((questionId) => keptById.has(questionId));
  return { ...form, questions, evaluationOrder };
};
