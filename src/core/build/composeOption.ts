import { andCondition } from '@inixiative/json-rules';
import { isNil, omitBy } from 'es-toolkit';
import type { ComposedOption } from '../shared/types';
import type { FormOption } from './types';

export const composeOption = ({ option, showWhen }: FormOption): ComposedOption => {
  const { id, value, label, description } = option;
  const composed = {
    id,
    value,
    label,
    description,
    showWhen: andCondition([option.showWhen ?? true, showWhen ?? true]),
  };
  return omitBy(composed, isNil) as ComposedOption;
};
