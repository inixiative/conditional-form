import type { FormQuestion } from '../shared/types';
import { findIssue } from './findIssue';
import type { DisplayedQuestion, Holds, WorkedOutQuestion } from './types';

export const displayQuestion = (
  question: FormQuestion,
  { problem, ...workedOut }: WorkedOutQuestion,
  holds: Holds,
): DisplayedQuestion => {
  const { key, type, input, label, description, requiredWhen } = question;
  const shown = workedOut.status === 'shown';
  const required = shown && requiredWhen !== undefined && holds(requiredWhen);
  const code = findIssue({ type, value: workedOut.value, problem, required });
  return {
    ...workedOut,
    key,
    type,
    input,
    label,
    ...(description !== undefined && { description }),
    shown,
    required,
    valid: !code,
    issues: code ? [{ key, code }] : [],
  } as DisplayedQuestion;
};
