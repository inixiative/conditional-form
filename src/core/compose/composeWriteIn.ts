import { andCondition, type Condition } from '@inixiative/json-rules';
import { invariant } from 'es-toolkit';
import { answerOf } from '../shared/answerOf';
import { isList } from '../shared/isList';
import type { ComposedQuestion } from '../shared/types';

/** A write-in applies while its option is the answer, or one of them, and its own conditions hold. */
export const composeWriteIn = (
  question: ComposedQuestion,
  questions: readonly ComposedQuestion[],
): ComposedQuestion => {
  const { key, writeInFor, conditions } = question;
  if (!writeInFor) return question;
  const { question: field, option: value } = writeInFor;
  const source = questions.find((each) => each.key === field);
  invariant(
    source?.options?.some((option) => answerOf(option) === value),
    `${key} is the write-in for ${JSON.stringify(value)} of ${field}, which has no such option`,
  );
  const operator = source?.type && isList(source.type) ? 'contains' : 'equals';
  return {
    ...question,
    conditions: andCondition([{ field, operator, value } as Condition, conditions]),
  };
};
