import type { IdOrValue, OptionValue } from './types';

/** What an option answers: its `id`, or its `value` when it has none. */
export const answerOf = ({ id, value }: IdOrValue): OptionValue => id ?? (value as OptionValue);
