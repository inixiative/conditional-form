import { type Lens, type LensNarrowing, pathSegments } from '@inixiative/json-rules';
import { DEFAULT_QUESTION_PATH } from '../shared/constants';
import { checkCondition } from './checkCondition';
import { FormDefinitionError } from './FormDefinitionError';
import { findDuplicateIds } from './findDuplicateIds';
import { listConditions } from './listConditions';
import { orderQuestions } from './orderQuestions';
import type { FormDefinition, FormDefinitionIssue } from './types';

export type CheckDefinitionOptions = {
  /** What a condition may read. Every condition is validated in it. */
  lens?: Lens | LensNarrowing;
};

/** Checks a form when it is saved, before there is anyone to build it for. Throws
 *  {@link FormDefinitionError} with the problems found, at most one of them a cycle. Returns the
 *  order the questions are worked out in. */
export const checkDefinition = (
  definition: FormDefinition,
  { lens }: CheckDefinitionOptions = {},
): string[] => {
  const { id, questions, questionPath = DEFAULT_QUESTION_PATH } = definition;
  if (pathSegments(questionPath)[0] === 'value')
    throw new Error(`Form ${id}: questionPath starts at value, where a row holds its answer`);

  const kindById = new Map(questions.map(({ questionId, kind }) => [questionId, kind]));
  const checked = questions
    .flatMap(listConditions)
    .map((placed) => checkCondition({ placed, kindById, questionPath, lens }));
  const { order, cycle } = orderQuestions([...kindById.keys()], checked);

  const issues: FormDefinitionIssue[] = [
    ...findDuplicateIds(questions),
    ...checked.flatMap((condition) => condition.issues),
  ];
  if (cycle)
    issues.push({
      code: 'cycle',
      questionId: cycle[0] as string,
      message: `questions decide each other: ${cycle.join(' reads ')}`,
    });
  if (issues.length > 0) throw new FormDefinitionError(id, issues);
  return order;
};
