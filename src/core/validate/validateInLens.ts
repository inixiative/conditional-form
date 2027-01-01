import { type LensNarrowing, validateNarrowing, validateRuleInLens } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';

/** Each condition must read what the lens shows, and compare it with what fits it. */
export const validateInLens = (
  questions: readonly ComposedQuestion[],
  lens: LensNarrowing,
): void => {
  const [mistake] = validateNarrowing(lens).errors;
  invariant(!mistake, `The lens over the form is wrong. ${mistake?.path}: ${mistake?.message}`);
  for (const question of questions)
    for (const condition of listConditions(question)) {
      const [error] = validateRuleInLens(condition, lens).errors;
      invariant(
        !error,
        `${question.key} has a condition that cannot work. ${error?.path}: ${error?.message}`,
      );
    }
};
