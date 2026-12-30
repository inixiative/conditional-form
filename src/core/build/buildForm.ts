import type { CheckOptions } from '@inixiative/json-rules';
import { DEFAULT_QUESTION_PATH } from '../shared/constants';
import type { BuiltForm } from '../shared/types';
import { applyContext } from './applyContext';
import { checkDefinition } from './checkDefinition';
import type { FormContext, FormDefinition } from './types';

export type BuildFormOptions = {
  definition: FormDefinition;
  /** Who the form is for. `{}` when no condition reads it. */
  context: FormContext;
  checkOptions?: CheckOptions;
};

/** Builds one person's form. Every test of the context is replaced by its result, and what those
 *  results rule out is left out, with the questions that depend only on it. Throws what
 *  {@link checkDefinition} throws. */
export const buildForm = ({ definition, context, checkOptions }: BuildFormOptions): BuiltForm => {
  const { id, questions, questionPath = DEFAULT_QUESTION_PATH } = definition;
  const evaluationOrder = checkDefinition(definition);
  const form = { id, questions, questionPath, evaluationOrder };
  return applyContext({ form, context, checkOptions });
};
