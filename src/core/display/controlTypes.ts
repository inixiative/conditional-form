import type { OptionValue, ValueByType, ValueType } from '../shared/types';
import type { DisplayedOf, FormDraft } from './types';

/** Merges one question's change into the draft. `commit` marks a finished edit (a tick or a pick,
 *  not a keystroke), for a store that groups typing into one undo step. */
export type UpdateDraft = (patch: FormDraft, options?: { commit?: boolean }) => void;

/** What can be set: an answer, or a range with one end still to fill. */
type Settable<Value> = Value extends readonly [infer Start, infer End]
  ? readonly [Start | null, End | null]
  : Value;

type Controls<Value> = {
  /** What the draft holds, as it was entered: half a range, or an entry that isn't valid. */
  entered: FormDraft[string];
  set: (value: Settable<Value>) => void;
  clear: () => void;
};

type ListControls = {
  /** Adds or removes one pick (see `pickOf`) of this render's list. Change several at once with `set`. */
  toggle: (value: OptionValue) => void;
};

/** A question on display, with the controls that change its answer. Its `type` says what `value`
 *  holds and `set` takes. */
export type EditableQuestion = {
  [Type in ValueType]: DisplayedOf<Type> &
    Controls<ValueByType[Type]> &
    (Type extends 'String[]' | 'Int[]' ? ListControls : unknown);
}[ValueType];
