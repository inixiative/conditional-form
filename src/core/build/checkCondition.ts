import type { Condition, Lens, LensNarrowing } from '@inixiative/json-rules';
import { uniq } from 'es-toolkit';
import { findRuleProblem } from './findRuleProblem';
import { findTestProblem } from './findTestProblem';
import { listLeaves } from './listLeaves';
import { listReads } from './listReads';
import { listUnknownOptions } from './listUnknownOptions';
import type { FormDefinitionIssue, PlacedCondition, QuestionsByKey } from './types';

export type CheckedCondition = {
  key: string;
  issues: FormDefinitionIssue[];
  /** The questions this one's answer depends on through the condition. */
  dependsOn: string[];
};

type CheckConditionOptions = {
  placed: PlacedCondition;
  questionsByKey: QuestionsByKey;
  lens?: Lens | LensNarrowing;
};

export const checkCondition = ({
  placed,
  questionsByKey,
  lens,
}: CheckConditionOptions): CheckedCondition => {
  const { condition, decidesAnswer, ...place } = placed;
  const { key, option } = place;
  const name = option === undefined ? key : `${key}, option ${option}`;
  const issue = (code: FormDefinitionIssue['code'], problem: string): FormDefinitionIssue => ({
    ...place,
    code,
    message: `${name}: ${problem}`,
  });

  const ruleProblem = findRuleProblem(condition, lens);
  if (ruleProblem) return { key, issues: [issue('invalidCondition', ruleProblem)], dependsOn: [] };

  const issues: FormDefinitionIssue[] = [];
  const dependsOn: string[] = [];
  for (const test of listLeaves(condition)) {
    const { questions, unknownPaths } = listReads(test as Condition, questionsByKey);
    dependsOn.push(...questions.map(({ question }) => question.key));
    for (const path of unknownPaths)
      issues.push(issue('unknownQuestion', `reads ${path}, which this form does not ask`));
    const problem = findTestProblem(test, questionsByKey);
    if (problem) issues.push(issue('invalidCondition', problem));
    for (const value of listUnknownOptions(test, questionsByKey))
      issues.push(
        issue(
          'unknownOption',
          `looks for ${test.field} to be ${JSON.stringify(value)}, which it does not offer`,
        ),
      );
  }
  return { key, issues, dependsOn: decidesAnswer ? uniq(dependsOn) : [] };
};
