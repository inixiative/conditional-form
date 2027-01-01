import { invariant } from 'es-toolkit';
import { answerOf } from '../shared/answerOf';
import { isList } from '../shared/isList';
import { isOptionValue } from '../shared/isOptionValue';
import type { ComposedQuestion } from '../shared/types';
import { composeQuestion } from './composeQuestion';
import type { Option, Question } from './types';

/** The question that asks for the text, when an option of this one is a write-in. */
export const composeWriteIn = ({ key, type, label, options }: Question): ComposedQuestion[] => {
  const writeIns = (options ?? []).filter(
    (option): option is Option => !isOptionValue(option) && Boolean(option.writeIn),
  );
  const [first] = writeIns;
  if (!first) return [];
  const isSeveral = type !== undefined && isList(type);
  const isOnlyOne = writeIns.length === 1;
  invariant(isOnlyOne || !isSeveral, `${key} takes several picks, so one option can be a write-in`);
  return [
    composeQuestion({
      key: `${key}WriteIn`,
      type: 'String',
      input: 'text',
      label: isOnlyOne ? first.label : label,
      conditions: isSeveral
        ? { field: key, operator: 'contains', value: answerOf(first) }
        : { field: key, operator: 'in', value: writeIns.map(answerOf) },
      required: true,
    }),
  ];
};
