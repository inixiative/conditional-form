import type { FormDefinitionIssue } from './types';

export class FormDefinitionError extends Error {
  readonly issues: readonly FormDefinitionIssue[];

  constructor(formId: string, issues: readonly FormDefinitionIssue[]) {
    super(`Form ${formId}: ${issues.map(({ message }) => message).join('; ')}`);
    this.name = 'FormDefinitionError';
    this.issues = issues;
  }
}
