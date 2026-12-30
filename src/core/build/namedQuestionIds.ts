import { isPlainObject } from 'es-toolkit';

const NAMING_KEYS = new Set(['field', 'operator', 'value', 'coerceType', 'error']);

/** The ids in a clause like `question.id equals "country"`, or null when it isn't one. */
export const namedQuestionIds = (clause: unknown, questionPath: string): string[] | null => {
  if (!isPlainObject(clause) || clause.field !== questionPath) return null;
  if (!Object.keys(clause).every((key) => NAMING_KEYS.has(key))) return null;
  if (clause.coerceType !== undefined && clause.coerceType !== 'String') return null;
  if (clause.operator === 'equals' && typeof clause.value === 'string') return [clause.value];
  if (clause.operator !== 'in' || !Array.isArray(clause.value)) return null;
  return clause.value.every((id) => typeof id === 'string') ? clause.value : null;
};
