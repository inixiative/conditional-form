import type { FormQuestion } from '../shared/types';
import type { FormDefinitionIssue } from './types';

/** Questions whose answers would land in the same place, and options offered twice. */
export const findDuplicates = (questions: readonly FormQuestion[]): FormDefinitionIssue[] => {
  const issues: FormDefinitionIssue[] = [];
  const keys = new Set<string>();
  for (const { key, options = [] } of questions) {
    if (keys.has(key)) issues.push({ code: 'duplicateKey', key, message: `${key} is asked twice` });
    keys.add(key);
    const values = new Set<string | number>();
    for (const { value } of options) {
      const message = `${key} offers ${value} twice`;
      if (values.has(value)) issues.push({ code: 'duplicateOption', key, option: value, message });
      values.add(value);
    }
  }
  for (const key of keys) {
    const segments = key.split('.');
    const outer = segments
      .map((_, index) => segments.slice(0, index).join('.'))
      .find((each) => keys.has(each));
    if (outer)
      issues.push({
        code: 'duplicateKey',
        key,
        message: `${key} is inside the answer to ${outer}`,
      });
  }
  return issues;
};
