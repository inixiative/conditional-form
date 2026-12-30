import type { AnswerValue, ValueType } from '../shared/types';
import { isUnanswered } from './isUnanswered';
import type { QuestionIssue, WorkedOutQuestion } from './types';

type Answered = {
  type: ValueType;
  value: AnswerValue | undefined;
  problem: WorkedOutQuestion['problem'];
  required: boolean;
};

export const findIssue = ({
  type,
  value,
  problem,
  required,
}: Answered): QuestionIssue['code'] | undefined => {
  if (problem) return problem;
  const unanswered = isUnanswered(type, value) || (type === 'Boolean' && value === false);
  return required && unanswered ? 'required' : undefined;
};
