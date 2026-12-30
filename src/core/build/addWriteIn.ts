import { invariant } from 'es-toolkit';
import { pickOf } from '../shared/pickOf';
import { isOptionValue } from './isOptionValue';
import type { Option, Question } from './types';

/** A question, followed by one for the text when an option of it is a write-in. */
export const addWriteIn = (question: Question): Question[] => {
  const { key, type, options } = question;
  const writeIns = (options ?? []).filter(
    (option): option is Option => !isOptionValue(option) && Boolean(option.writeIn),
  );
  const [first] = writeIns;
  if (!first) return [question];
  const isList = type.endsWith('[]');
  const isOnlyOne = writeIns.length === 1;
  invariant(isOnlyOne || !isList, `${key} takes several picks, so one option can be a write-in`);
  return [
    question,
    {
      key: `${key}WriteIn`,
      type: 'String',
      input: 'text',
      label: isOnlyOne ? first.label : question.label,
      conditions: isList
        ? { field: key, operator: 'contains', value: pickOf(first) }
        : { field: key, operator: 'in', value: writeIns.map(pickOf) },
      required: true,
    },
  ];
};
