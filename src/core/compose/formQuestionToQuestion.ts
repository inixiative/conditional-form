import { andCondition, type Condition } from '@inixiative/json-rules';
import { formModels } from './engineGlobals';
import { readOptions } from './readOptions';
import { readRow } from './readRow';
import type { Question } from './types';
import { yoursToOurs } from './yoursToOurs';

/** A stored question with what this form says about it, and its position on the form. */
export const formQuestionToQuestion = (row: unknown): Question & { position: unknown } => {
  const formQuestion = readRow('formQuestion', row);
  const question = readRow('question', formQuestion.question);
  const { types, inputs } = formModels().question ?? {};
  return {
    ...(question as Pick<Question, 'key' | 'label' | 'description' | 'model' | 'writeInFor'>),
    ...(formQuestion as Pick<Question, 'required' | 'default' | 'reask'>),
    position: formQuestion.position,
    id: question.id as Question['id'],
    formQuestionId: formQuestion.id as Question['formQuestionId'],
    type: yoursToOurs(types, question.type),
    input: yoursToOurs(inputs, question.input),
    conditions: andCondition([
      (question.conditions ?? true) as Condition,
      (formQuestion.conditions ?? true) as Condition,
    ]),
    options: readOptions(question.options),
  };
};
