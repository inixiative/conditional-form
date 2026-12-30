import type { CheckOptions } from '@inixiative/json-rules';
import type { BuiltForm } from '../shared/types';
import { addOtherQuestions } from './addOtherQuestions';
import { applyContext } from './applyContext';
import { FormDefinitionError } from './FormDefinitionError';
import { inspectDefinition } from './inspectDefinition';
import type { FormContext, FormDefinition } from './types';

export type BuildFormOptions = {
  definition: FormDefinition;
  /** Who the form is for, by `map:Model`. `{}` when no condition reads it. */
  context: FormContext;
  /** `now` defaults to the current time. */
  checkOptions?: CheckOptions;
};

/** Builds one person's form. Every test of the context alone is replaced by its result, and what
 *  those results rule out is left out, with the questions that depend only on it. Throws what
 *  {@link checkDefinition} throws, except over an option that is gone: a condition on it is false. */
export const buildForm = ({ definition, context, checkOptions }: BuildFormOptions): BuiltForm => {
  const { id } = definition;
  const misnamed = Object.keys(context).find((name) => !name.includes(':'));
  if (misnamed !== undefined)
    throw new Error(`Form ${id}: name the context by map:Model (actor:User), not ${misnamed}`);

  const questions = addOtherQuestions(definition.questions);
  const inspected = inspectDefinition({ ...definition, questions });
  const issues = inspected.issues.filter(({ code }) => code !== 'unknownOption');
  if (issues.length > 0) throw new FormDefinitionError(id, issues);
  return applyContext({
    id,
    questions,
    evaluationOrder: inspected.order,
    context,
    checkOptions: { now: new Date(), ...checkOptions },
  });
};
