import {
  type Condition,
  type Lens,
  type LensNarrowing,
  listBindings,
  validateRule,
  validateRuleInLens,
} from '@inixiative/json-rules';

/** What json-rules finds wrong with a condition, before anything about the form. */
export const findRuleProblem = (
  condition: Condition,
  lens?: Lens | LensNarrowing,
): string | null => {
  const shape = validateRule(condition, { target: 'check' });
  if (!shape.ok) return shape.errors.map(({ message }) => message).join(', ');
  const unfilled = listBindings(condition);
  if (unfilled.length > 0) return `leaves ${unfilled.join(', ')} unfilled; bind it first`;
  if (!lens) return null;
  const surface = validateRuleInLens(condition, lens);
  return surface.ok ? null : surface.errors.map(({ message }) => message).join(', ');
};
