import {
  type EngineGlobalDefaults,
  engineGlobals,
  registerEngineGlobals,
} from '@inixiative/globals';
import type { Input } from '../../shared/inputs';
import type { ValueType } from '../../shared/valueTypes';
import type { Column, Part } from './columns';
import { validateModels } from './validateModels';

/** Your name, or names, for each of ours. */
export type Names<Ours extends string> = Partial<Record<Ours, string | readonly string[]>>;

/** Where one of your models holds what the library reads. */
type Model<P extends Part> = {
  /** Your name for a column, where it differs from ours. A dot goes into a related row or a Json
   *  column: `definition.settings.choices`. */
  columns?: Partial<Record<Column<P>, string>>;
};

export type ConditionalFormModels = {
  form?: Model<'form'>;
  formQuestion?: Model<'formQuestion'>;
  question?: Model<'question'> & {
    /** Yours for each of our types: `{ String: ['dropdown', 'shortText'] }`. */
    types?: Names<ValueType>;
    /** Yours for each of our inputs: `{ select: 'dropdown' }`. */
    inputs?: Names<Input>;
  };
  option?: Model<'option'>;
};

declare module '@inixiative/globals' {
  interface EngineGlobalValues {
    /** How `composeForm` reads your stored forms. What you leave out goes by our name. */
    'conditionalForm.models': ConditionalFormModels;
  }
}

/** This library's settings in `engineGlobals`. Exported so the built types keep the declaration above. */
export type ConditionalFormEngineGlobals = EngineGlobalDefaults<'conditionalForm'>;

registerEngineGlobals('conditionalForm', { models: {} }, { models: validateModels });

/** Read the setting through this, so that it is registered by then. */
export const formModels = (): ConditionalFormModels => engineGlobals.get('conditionalForm.models');
