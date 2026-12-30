import type { AnswerValue } from '../shared/types';
import { isEmptyList } from './isEmptyList';
import type { QuestionIssue, WorkedOutQuestion } from './types';

type Answered = {
  value: AnswerValue | undefined;
  problem: WorkedOutQuestion['problem'];
  required: boolean;
};

export const findIssue = ({
  value,
  problem,
  required,
}: Answered): QuestionIssue['code'] | undefined => {
  if (problem) return problem;
  const unanswered = value === undefined || value === false || isEmptyList(value);
  return required && unanswered ? 'required' : undefined;
};
