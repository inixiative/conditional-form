import type { Condition } from '@inixiative/json-rules';
import { uniq } from 'es-toolkit';
import { listLeaves } from './listLeaves';
import { listQuestionIds } from './listQuestionIds';
import { readsAnswers } from './readsAnswers';
import { readsContext } from './readsContext';
import type { QuestionReads } from './types';

/** The questions whose answers a condition reads, or why that can't be known. */
export const readQuestions = (
  condition: Condition,
  questionPath: string,
): QuestionReads | { problem: string } => {
  const questionIds: string[] = [];
  const dateQuestionIds: string[] = [];
  for (const leaf of listLeaves(condition).filter(readsAnswers)) {
    const ids = listQuestionIds(leaf, questionPath);
    if (!ids) return { problem: `reads the answers without naming a question by ${questionPath}` };
    if (readsContext(leaf)) return { problem: 'compares an answer with the context in one test' };
    questionIds.push(...ids);
    const comparesDate = listLeaves(leaf.condition as Condition).some(
      (test) => 'dateOperator' in test,
    );
    if (comparesDate) dateQuestionIds.push(...ids);
  }
  return { questionIds: uniq(questionIds), dateQuestionIds: uniq(dateQuestionIds) };
};
