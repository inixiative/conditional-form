import type { OptionValue } from './types';

export const isOptionValue = (option: unknown): option is OptionValue =>
  typeof option === 'string' || typeof option === 'number';
