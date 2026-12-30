import type { OptionValue, QuestionOption } from './types';

/** What picking an option answers: its `id`, or its `value` when it has none. */
export const pickOf = ({ id, value }: Pick<QuestionOption, 'id' | 'value'>): OptionValue =>
  id ?? (value as OptionValue);
