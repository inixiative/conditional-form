import { isNil, omitBy } from 'es-toolkit';
import { isOptionValue } from '../../shared/isOptionValue';
import type { ComposedOption, OptionValue } from '../../shared/types';
import type { Option } from './types';

export const composeOption = (option: Option | OptionValue): ComposedOption => {
  if (isOptionValue(option)) return { value: option, label: String(option), conditions: true };
  const { id, value, label, description, conditions } = option;
  return omitBy(
    { id, value, label, description, conditions: conditions ?? true },
    isNil,
  ) as ComposedOption;
};
