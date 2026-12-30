import type { FormQuestion } from '../shared/types';
import type { PlacedCondition } from './types';

/** Every condition a question carries, its options' included. */
export const listConditions = (question: FormQuestion): PlacedCondition[] => {
  const { key, showWhen, requiredWhen, options = [] } = question;
  const placed: PlacedCondition[] = [];
  if (showWhen !== undefined) placed.push({ key, condition: showWhen, decidesAnswer: true });
  if (requiredWhen !== undefined)
    placed.push({ key, condition: requiredWhen, decidesAnswer: false });
  for (const { value, showWhen: condition } of options)
    if (condition !== undefined)
      placed.push({ key, option: value, condition, decidesAnswer: true });
  return placed;
};
