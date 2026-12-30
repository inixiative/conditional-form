import { pickOf } from '../shared/pickOf';
import type { OptionValue } from '../shared/types';
import type { DisplayedQuestion } from './types';

/** Picks whose option isn't offered now. An edit keeps them, so they return if the option does. */
export const listWithheldPicks = (
  { options }: DisplayedQuestion,
  entered: unknown,
): OptionValue[] => {
  if (!options || !Array.isArray(entered)) return [];
  const offered = new Set<unknown>(options.map(pickOf));
  return entered.filter((pick) => !offered.has(pick));
};
