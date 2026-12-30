import { pathSegments } from '@inixiative/json-rules';
import type { AnswerValue } from '../shared/types';

/** An answer as conditions read it: `{ question: { id }, value }`, one row per pick. */
export const toAnswerRows = (
  questionPath: string,
  questionId: string,
  value: AnswerValue | undefined,
): object[] => {
  if (value === undefined) return [];
  const named = pathSegments(questionPath).reduceRight<unknown>(
    (inner, key) => ({ [key]: inner }),
    questionId,
  ) as object;
  const values = Array.isArray(value) ? value : [value];
  return values.map((each) => ({ ...named, value: each }));
};
