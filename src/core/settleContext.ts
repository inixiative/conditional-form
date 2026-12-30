import {
  type CheckOptions,
  type Condition,
  type ConditionNode,
  check,
  listFields,
} from '@inixiative/json-rules';
import { keyBy } from 'es-toolkit';
import { mapLeaves } from './mapLeaves';
import { ANSWERS, questionReads, readsAnswers } from './questionReads';
import type { CompiledForm, FormContext, FormQuestion } from './types';

export type SettleContextOptions = {
  form: CompiledForm;
  context: FormContext;
  checkOptions?: CheckOptions;
};

/** The form to give a browser: every test of the context is replaced by its result, and what those
 *  results rule out is left out, with the questions that depend only on it. The page resolves it
 *  with no context. The server still resolves the full form on submit. Throws where one test
 *  compares an answer with the context. */
export const settleContext = ({
  form,
  context,
  checkOptions,
}: SettleContextOptions): CompiledForm => {
  const ruledOut = new Set<string>();
  const holds = (condition: Condition, data: FormContext) =>
    check(condition, data, checkOptions) === true;

  const settleLeaf = (node: ConditionNode): Condition => {
    const condition = node as Condition;
    if (!readsAnswers(node)) return holds(condition, context);
    const { questionIds } = questionReads(condition, form.questionPath);
    if (questionIds.every((questionId) => ruledOut.has(questionId)))
      return holds(condition, { ...context, [ANSWERS]: [] });
    if (listFields(condition).some((path) => path !== ANSWERS))
      throw new Error(
        `settleContext: form ${form.id} compares an answer with the context, which the page may not see`,
      );
    return condition;
  };
  const settleShown = <Value extends { showWhen?: Condition }>(value: Value): Value[] => {
    if (value.showWhen === undefined) return [value];
    const showWhen = mapLeaves(value.showWhen, settleLeaf);
    return showWhen === false ? [] : [{ ...value, showWhen }];
  };
  const settleQuestion = (question: FormQuestion): FormQuestion | undefined => {
    const [shown] = settleShown(question);
    if (!shown || !('options' in shown)) return shown;
    const options = shown.options.flatMap(settleShown);
    return options.length > 0 ? { ...shown, options } : undefined;
  };

  const questionsById = keyBy(form.questions, ({ questionId }) => questionId);
  const settledById = new Map<string, FormQuestion>();
  for (const questionId of form.evaluationOrder) {
    const question = settleQuestion(questionsById[questionId] as FormQuestion);
    if (question) settledById.set(questionId, question);
    else ruledOut.add(questionId);
  }

  const questions = form.questions.flatMap(({ questionId }): FormQuestion[] => {
    const question = settledById.get(questionId);
    if (!question) return [];
    if (question.requiredWhen === undefined) return [question];
    return [{ ...question, requiredWhen: mapLeaves(question.requiredWhen, settleLeaf) }];
  });
  return {
    ...form,
    questions,
    evaluationOrder: form.evaluationOrder.filter((questionId) => settledById.has(questionId)),
  };
};
