import type { ValueType } from '../shared/types';
import { isListType } from '../shared/typeTraits';

/** Whether there is nothing to send. An empty list is an answer only to a `Json` question. */
export const isUnanswered = (type: ValueType, value: unknown): boolean =>
  value === undefined || (isListType(type) && (value as readonly unknown[]).length === 0);
