import type { AnswerValue } from './types';

/** Whether there is nothing to send. */
export const isUnanswered = (value: AnswerValue | undefined): value is undefined =>
  value === undefined || (Array.isArray(value) && value.length === 0);
