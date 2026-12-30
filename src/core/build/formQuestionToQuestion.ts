import { andCondition, type Condition } from '@inixiative/json-rules';
import type { Column } from './columns';
import { formModels } from './engineGlobals';
import { readOptions } from './readOptions';
import { readRow } from './readRow';
import type { Question } from './types';
import { yoursToOurs } from './yoursToOurs';

/** A stored question with what this form says about it. */
export const formQuestionToQuestion = (
  asked: Record<Column<'formQuestion'>, unknown>,
): Question => {
  const question = readRow('question', asked.question);
  const { types, inputs } = formModels().question ?? {};
  return {
    ...(question as Pick<Question, 'key' | 'label' | 'description'>),
    ...(asked as Pick<Question, 'required' | 'default' | 'reask'>),
    id: question.id as Question['id'],
    formQuestionId: asked.id as Question['formQuestionId'],
    type: yoursToOurs(types, question.type),
    input: yoursToOurs(inputs, question.input),
    conditions: andCondition([
      (question.conditions ?? true) as Condition,
      (asked.conditions ?? true) as Condition,
    ]),
    options: readOptions(question.options),
  };
};
