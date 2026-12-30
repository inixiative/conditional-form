import type { OptionValue } from '../shared/types';
import type { DisplayedQuestion } from './types';

/** Picks whose option isn't offered now. An edit keeps them, so they return if the option does. */
export const listWithheldPicks = (
  { options }: DisplayedQuestion,
  entered: unknown,
): OptionValue[] => {
  if (!options || !Array.isArray(entered)) return [];
  const offered = new Set<unknown>(options.map(({ value }) => value));
  return entered.filter((value) => !offered.has(value));
};
