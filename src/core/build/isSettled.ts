import { canTakeDefault } from '../shared/canTakeDefault';
import type { ComposedQuestion } from '../shared/types';

/** Whether the default is this person's answer, whatever they enter. */
export const isSettled = (question: ComposedQuestion): boolean =>
  question.conditions === true &&
  question.reask === false &&
  canTakeDefault(
    question,
    question.options?.filter(({ conditions }) => conditions === true),
  );
