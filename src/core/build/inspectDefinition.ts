import type { Lens, LensNarrowing } from '@inixiative/json-rules';
import { checkCondition } from './checkCondition';
import { findDuplicates } from './findDuplicates';
import { findQuestionProblems } from './findQuestionProblems';
import { listConditions } from './listConditions';
import { orderQuestions } from './orderQuestions';
import type { FormDefinition, FormDefinitionIssue } from './types';

type Inspected = { order: string[]; issues: FormDefinitionIssue[] };

/** The problems in a form whose `other` flags are already replaced, and the order its questions are
 *  worked out in. */
export const inspectDefinition = (
  { questions, customInputs }: FormDefinition,
  lens?: Lens | LensNarrowing,
): Inspected => {
  const questionIssues = questions.flatMap((question) =>
    findQuestionProblems(question, customInputs).map(
      (problem): FormDefinitionIssue => ({
        code: 'invalidQuestion',
        key: question.key,
        message: `${question.key}: ${problem}`,
      }),
    ),
  );
  const questionsByKey = new Map(questions.map((question) => [question.key, question]));
  const checked = questions
    .flatMap(listConditions)
    .map((placed) => checkCondition({ placed, questionsByKey, lens }));
  const { order, cycle } = orderQuestions([...questionsByKey.keys()], checked);

  const issues = [
    ...findDuplicates(questions),
    ...questionIssues,
    ...checked.flatMap((condition) => condition.issues),
  ];
  if (cycle)
    issues.push({
      code: 'cycle',
      key: cycle[0] as string,
      message: `questions decide each other: ${cycle.join(' reads ')}`,
    });
  return { order, issues };
};
