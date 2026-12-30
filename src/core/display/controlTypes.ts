import type {
  DisplayedBoolean,
  DisplayedChoice,
  DisplayedDate,
  DisplayedMultiChoice,
  DisplayedNumber,
  DisplayedText,
  FormDraft,
} from './types';

/** Merges one question's change into the draft. `commit` marks a finished edit (a tick or a pick,
 *  not a keystroke), for a store that groups typing into one undo step. */
export type UpdateDraft = (patch: FormDraft, options?: { commit?: boolean }) => void;

type Controls<Value> = { set: (value: Value) => void; clear: () => void };

/** A question on display, with the controls that change its answer. */
export type EditableQuestion =
  | (DisplayedBoolean & Controls<boolean>)
  | (DisplayedText & Controls<string>)
  | (DisplayedNumber & Controls<number>)
  | (DisplayedDate & Controls<string>)
  | (DisplayedChoice & Controls<string>)
  | (DisplayedMultiChoice &
      Controls<readonly string[]> & {
        /** Flips one pick of this render's value. Change several at once with `set`. */
        toggle: (optionId: string) => void;
      });
