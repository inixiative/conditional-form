import type { ComposedQuestion } from '../shared/types';
import { listAnswersRead } from './listAnswersRead';
import { listShowConditions } from './listShowConditions';

/** The keys, each after the ones that decide it. Throws when questions decide each other. */
export const orderQuestions = (questions: readonly ComposedQuestion[]): string[] => {
  const questionsByKey = new Map(questions.map((question) => [question.key, question]));
  const keys = new Set(questionsByKey.keys());
  const order = new Set<string>();
  const path: string[] = [];

  const visit = (key: string): void => {
    if (order.has(key)) return;
    const start = path.indexOf(key);
    if (start >= 0)
      throw new Error(
        `questions decide each other: ${[...path.slice(start), key].join(' reads ')}`,
      );
    path.push(key);
    for (const condition of listShowConditions(questionsByKey.get(key) as ComposedQuestion))
      listAnswersRead(condition, keys).forEach(visit);
    path.pop();
    order.add(key);
  };
  for (const key of keys) visit(key);
  return [...order];
};
