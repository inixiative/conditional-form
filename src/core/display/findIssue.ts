import type { AnswerValue } from '../shared/types';
import { isEmptyList } from './isEmptyList';
import type { QuestionIssue } from './types';

type Answered = { value: AnswerValue | undefined; invalidType?: boolean; required: boolean };

export const findIssue = ({
  value,
  invalidType,
  required,
}: Answered): QuestionIssue['code'] | undefined => {
  if (invalidType) return 'invalidType';
  const unanswered = value === undefined || value === false || isEmptyList(value);
  return required && unanswered ? 'required' : undefined;
};
