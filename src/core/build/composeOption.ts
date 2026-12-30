import { invariant, isNil, omitBy } from 'es-toolkit';
import type { ComposedOption, OptionValue } from '../shared/types';
import { isOptionValue } from './isOptionValue';
import type { Option } from './types';

export const composeOption = (option: Option | OptionValue): ComposedOption => {
  if (isOptionValue(option)) return { value: option, label: String(option), conditions: true };
  const { id, value, label, description, conditions } = option;
  invariant(
    !isNil(id) || isOptionValue(value),
    `the option ${label} needs an id, or text or a number as its value`,
  );
  const composed = { id, value, label, description, conditions: conditions ?? true };
  return omitBy(composed, isNil) as ComposedOption;
};
