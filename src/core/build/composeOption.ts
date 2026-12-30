import { isNil, omitBy } from 'es-toolkit';
import type { ComposedOption, OptionValue } from '../shared/types';
import { isOptionValue } from './isOptionValue';
import type { Option } from './types';

export const composeOption = (option: Option | OptionValue): ComposedOption => {
  if (isOptionValue(option)) return { value: option, label: String(option), conditions: true };
  const { id, value, label, description, conditions } = option;
  if (isNil(id) && isNil(value)) throw new Error(`the option ${label} has no id or value`);
  const composed = { id, value, label, description, conditions: conditions ?? true };
  return omitBy(composed, isNil) as ComposedOption;
};
