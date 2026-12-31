import {
  type ArrayRule,
  type CheckOptions,
  type Condition,
  check,
  endpointKey,
} from '@inixiative/json-rules';
import { attempt, keyBy } from 'es-toolkit';
import { pickOf } from '../../shared/pickOf';
import type { ComposedQuestion } from '../../shared/types';

/** Turns a test of the row that was picked into one of the pick itself: `context:Template.isPro`
 *  becomes `templateId in ['t1']`. Each option is tried with the row that has its id. */
export const resolvePicked = (
  test: Condition,
  { key, type, model = '', options = [] }: ComposedQuestion,
  given: Readonly<Record<string, unknown>>,
  checkOptions: CheckOptions,
): Condition => {
  const field = endpointKey({ fieldMap: 'context', model });
  const rows = [given[field] ?? []].flat() as Record<string, unknown>[];
  const rowsById = keyBy(rows, ({ id }) => String(id));
  const picks = options.map(pickOf);
  const holds = (condition: Condition, picked: unknown) =>
    attempt(() => check(condition, { ...given, [field]: picked }, checkOptions))[1] === true;

  if (type.endsWith('[]')) {
    const resolveEach = (condition: Condition): Condition => {
      const isOne = { field, arrayOperator: 'any', condition } as Condition;
      const value = picks.filter((pick) => holds(isOne, [rowsById[String(pick)] ?? {}]));
      return { field: '$', operator: 'in', value };
    };
    const { condition, filter } = test as ArrayRule;
    return {
      ...(test as ArrayRule),
      field: key,
      ...(condition !== undefined && { condition: resolveEach(condition) }),
      ...(filter !== undefined && { filter: resolveEach(filter) }),
    } as Condition;
  }
  const holdsForNone = holds(test, undefined);
  const value = picks.filter((pick) => holds(test, rowsById[String(pick)]) !== holdsForNone);
  return { field: key, operator: holdsForNone ? 'notIn' : 'in', value };
};
