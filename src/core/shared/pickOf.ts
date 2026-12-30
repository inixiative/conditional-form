import type { OptionPick, OptionValue } from './types';

/** What picking an option answers: its `id`, or its `value` when it has none. */
export const pickOf = ({ id, value }: OptionPick): OptionValue => id ?? (value as OptionValue);
