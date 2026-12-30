import type { Lens, LensNarrowing } from '@inixiative/json-rules';
import type { FormQuestion } from '../shared/types';
import { findRuleProblem } from './findRuleProblem';
import { readQuestions } from './readQuestions';
import type { FormDefinitionIssue, PlacedCondition } from './types';

export type CheckedCondition = {
  questionId: string;
  issues: FormDefinitionIssue[];
  /** The questions this one's answer depends on through the condition. */
  dependsOn: string[];
};

type CheckConditionOptions = {
  placed: PlacedCondition;
  kindById: ReadonlyMap<string, FormQuestion['kind']>;
  questionPath: string;
  lens?: Lens | LensNarrowing;
};

export const checkCondition = ({
  placed,
  kindById,
  questionPath,
  lens,
}: CheckConditionOptions): CheckedCondition => {
  const { condition, decidesAnswer, ...place } = placed;
  const { questionId, optionId } = place;
  const name = optionId ? `${questionId}, option ${optionId}` : questionId;
  const issue = (code: FormDefinitionIssue['code'], problem: string): FormDefinitionIssue => ({
    ...place,
    code,
    message: `${name}: ${problem}`,
  });

  const problem = findRuleProblem(condition, lens);
  if (problem) return { questionId, issues: [issue('invalidCondition', problem)], dependsOn: [] };
  const reads = readQuestions(condition, questionPath);
  if ('problem' in reads)
    return { questionId, issues: [issue('invalidCondition', reads.problem)], dependsOn: [] };

  const issues = reads.questionIds
    .filter((id) => !kindById.has(id))
    .map((id) => issue('unknownQuestion', `reads ${id}, which this form does not ask`));
  for (const id of reads.dateQuestionIds) {
    const kind = kindById.get(id);
    if (kind !== undefined && kind !== 'date')
      issues.push(issue('invalidCondition', `compares ${id}, a ${kind} question, as a date`));
  }
  const dependsOn = decidesAnswer ? reads.questionIds.filter((id) => kindById.has(id)) : [];
  return { questionId, issues, dependsOn };
};
