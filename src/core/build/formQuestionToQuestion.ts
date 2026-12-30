import { andCondition, type Condition } from '@inixiative/json-rules';
import { isNil } from 'es-toolkit';
import type { OptionValue } from '../shared/types';
import type { Column } from './columns';
import { formModels } from './engineGlobals';
import { isOptionValue } from './isOptionValue';
import { readOptions } from './readOptions';
import { readRow } from './readRow';
import type { Question } from './types';

/** A stored question with what this form says about it. */
export const formQuestionToQuestion = (
  asked: Record<Column<'formQuestion'>, unknown>,
): Question => {
  const question = readRow('question', asked.question);
  const { types = {}, inputs = {} } = formModels().question ?? {};
  const type = types[question.type as string] ?? question.type;
  const { presetValue } = asked;
  const hasPreset = !isNil(presetValue);
  if (hasPreset && (!isOptionValue(presetValue) || String(type).endsWith('[]')))
    throw new Error(`the preset value of ${question.key} must be one text or number`);
  return {
    ...(question as Question),
    type: type as Question['type'],
    input: inputs[question.input as string] ?? (question.input as Question['input']),
    description: (asked.description ?? question.description) as string | undefined,
    conditions: andCondition([
      (question.conditions ?? true) as Condition,
      (asked.conditions ?? true) as Condition,
    ]),
    requiredWhen: asked.requiredWhen as Condition | undefined,
    // The only option of a question is sent without being shown.
    options: hasPreset ? [presetValue as OptionValue] : readOptions(question.options),
  };
};
