import type { FormQuestion } from '../shared/types';
import { findIssue } from './findIssue';
import type { DisplayedQuestion, Holds, WorkedOutQuestion } from './types';

export const displayQuestion = (
  question: FormQuestion,
  { invalidType, ...workedOut }: WorkedOutQuestion,
  holds: Holds,
): DisplayedQuestion => {
  const { questionId, kind, label, description, requiredWhen } = question;
  const shown = workedOut.status === 'shown';
  const required = shown && requiredWhen !== undefined && holds(requiredWhen);
  const code = findIssue({ value: workedOut.value, invalidType, required });
  return {
    ...workedOut,
    questionId,
    kind,
    label,
    ...(description !== undefined && { description }),
    shown,
    required,
    valid: !code,
    issues: code ? [{ questionId, code }] : [],
  } as DisplayedQuestion;
};
