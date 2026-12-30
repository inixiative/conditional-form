import type { FormQuestion } from '../shared/types';
import type { FormDefinitionIssue } from './types';

export const findDuplicateIds = (questions: readonly FormQuestion[]): FormDefinitionIssue[] => {
  const issues: FormDefinitionIssue[] = [];
  const questionIds = new Set<string>();
  for (const question of questions) {
    const { questionId } = question;
    if (questionIds.has(questionId))
      issues.push({ code: 'duplicateId', questionId, message: `${questionId} is asked twice` });
    questionIds.add(questionId);
    if (!('options' in question)) continue;
    const optionIds = new Set<string>();
    for (const { optionId } of question.options) {
      const message = `${questionId} offers ${optionId} twice`;
      if (optionIds.has(optionId))
        issues.push({ code: 'duplicateId', questionId, optionId, message });
      optionIds.add(optionId);
    }
  }
  return issues;
};
