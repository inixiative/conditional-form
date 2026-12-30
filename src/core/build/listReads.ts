import { type Condition, listFields, pathSegments } from '@inixiative/json-rules';
import type { QuestionsByKey, TestReads } from './types';

/** What one test reads. A path starting with `map:Model` is the context; any other is an answer. */
export const listReads = (test: Condition, questionsByKey: QuestionsByKey): TestReads => {
  const reads: TestReads = { questions: [], contextPaths: [], unknownPaths: [] };
  for (const path of listFields(test)) {
    const segments = pathSegments(path).map(String);
    if (segments[0]?.includes(':')) {
      reads.contextPaths.push(path);
      continue;
    }
    const length = segments.findIndex((_, index) =>
      questionsByKey.has(segments.slice(0, index + 1).join('.')),
    );
    const question = questionsByKey.get(segments.slice(0, length + 1).join('.'));
    if (question) reads.questions.push({ question, inside: segments.slice(length + 1) });
    else reads.unknownPaths.push(path);
  }
  return reads;
};
