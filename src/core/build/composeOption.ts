import { isNil, omitBy } from 'es-toolkit';
import type { ComposedOption } from '../shared/types';
import { combineConditions } from './combineConditions';
import type { FormOption } from './types';

export const composeOption = ({ option, showWhen }: FormOption): ComposedOption => {
  const { id, value, label, description } = option;
  const composed = {
    id,
    value,
    label,
    description,
    showWhen: combineConditions(option.showWhen, showWhen),
  };
  return omitBy(composed, isNil) as ComposedOption;
};
