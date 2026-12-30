import type { Lens, LensNarrowing } from '@inixiative/json-rules';
import { addOtherQuestions } from './addOtherQuestions';
import { FormDefinitionError } from './FormDefinitionError';
import { inspectDefinition } from './inspectDefinition';
import type { FormDefinition } from './types';

export type CheckDefinitionOptions = {
  /** What a condition may read. Every condition is validated in it. */
  lens?: Lens | LensNarrowing;
};

/** Checks a form when it is saved, before there is anyone to build it for. Throws
 *  {@link FormDefinitionError} with the problems found, at most one of them a cycle. */
export const checkDefinition = (
  definition: FormDefinition,
  { lens }: CheckDefinitionOptions = {},
): void => {
  const questions = addOtherQuestions(definition.questions);
  const { issues } = inspectDefinition({ ...definition, questions }, lens);
  if (issues.length > 0) throw new FormDefinitionError(definition.id, issues);
};
