import type { FormQuestion } from '../shared/types';
import type { PlacedCondition } from './types';

/** Every condition a question carries, its options' included. */
export const listConditions = (question: FormQuestion): PlacedCondition[] => {
  const { questionId, showWhen, requiredWhen } = question;
  const options = 'options' in question ? question.options : [];
  const placed: PlacedCondition[] = [];
  if (showWhen !== undefined) placed.push({ questionId, condition: showWhen, decidesAnswer: true });
  if (requiredWhen !== undefined)
    placed.push({ questionId, condition: requiredWhen, decidesAnswer: false });
  for (const { optionId, showWhen: condition } of options)
    if (condition !== undefined)
      placed.push({ questionId, optionId, condition, decidesAnswer: true });
  return placed;
};
