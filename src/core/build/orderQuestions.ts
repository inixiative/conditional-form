import type { ComposedQuestion } from '../shared/types';
import { listAnswersRead } from './listAnswersRead';
import { listDecidingConditions } from './listDecidingConditions';

/** The questions, each after the ones that decide it. Throws when questions decide each other. */
export const orderQuestions = (questions: readonly ComposedQuestion[]): ComposedQuestion[] => {
  const byKey = new Map(questions.map((question) => [question.key, question]));
  const ordered = new Set<ComposedQuestion>();
  const path: string[] = [];

  const visit = (question: ComposedQuestion): void => {
    if (ordered.has(question)) return;
    const { key } = question;
    const start = path.indexOf(key);
    if (start >= 0)
      throw new Error(
        `questions decide each other: ${[...path.slice(start), key].join(' reads ')}`,
      );
    path.push(key);
    for (const condition of listDecidingConditions(question))
      for (const read of listAnswersRead(condition, byKey.keys()))
        visit(byKey.get(read) as ComposedQuestion);
    path.pop();
    ordered.add(question);
  };
  questions.forEach(visit);
  return [...ordered];
};
