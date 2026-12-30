import type { DisplayedMultiChoice, FormDraft } from './types';

/** Picks whose option isn't offered now. An edit keeps them, so they return if the option does. */
export const listWithheldPicks = (
  { options }: DisplayedMultiChoice,
  entered: FormDraft[string],
): string[] => {
  if (!Array.isArray(entered)) return [];
  const offered = new Set(options.map(({ optionId }) => optionId));
  return entered.filter((id) => !offered.has(id));
};
