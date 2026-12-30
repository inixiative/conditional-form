import type { OptionValue } from '../shared/types';

export const isOptionValue = (option: unknown): option is OptionValue =>
  typeof option === 'string' || typeof option === 'number';
