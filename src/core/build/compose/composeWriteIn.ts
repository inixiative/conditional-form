import { invariant } from 'es-toolkit';
import { isOptionValue } from '../../shared/isOptionValue';
import { pickOf } from '../../shared/pickOf';
import type { ComposedQuestion } from '../../shared/types';
import { composeQuestion } from './composeQuestion';
import type { Option, Question } from './types';

/** The question that asks for the text, when an option of this one is a write-in. */
export const composeWriteIn = ({ key, type, label, options }: Question): ComposedQuestion[] => {
  const writeIns = (options ?? []).filter(
    (option): option is Option => !isOptionValue(option) && Boolean(option.writeIn),
  );
  const [first] = writeIns;
  if (!first) return [];
  const isList = type?.endsWith('[]');
  const isOnlyOne = writeIns.length === 1;
  invariant(isOnlyOne || !isList, `${key} takes several picks, so one option can be a write-in`);
  return [
    composeQuestion({
      key: `${key}WriteIn`,
      type: 'String',
      input: 'text',
      label: isOnlyOne ? first.label : label,
      conditions: isList
        ? { field: key, operator: 'contains', value: pickOf(first) }
        : { field: key, operator: 'in', value: writeIns.map(pickOf) },
      required: true,
    }),
  ];
};
