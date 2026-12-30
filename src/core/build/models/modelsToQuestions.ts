import type { FormQuestion } from '../../shared/types';
import { modelToQuestion } from './modelToQuestion';
import { rowsToQuestions } from './rowsToQuestions';
import type { FormConfig, ModelRows, UnreachableRow } from './types';

export type ModelsToQuestionsOptions = { config: FormConfig; data: ModelRows };

export type ModelsToQuestions = {
  /** For a form definition: the models' questions in the order of the config, then the stored ones
   *  in the order of their rows. */
  questions: FormQuestion[];
  /** Rows that no answer can bring into the form. They are not an error: a new question starts out
   *  attached to nothing. */
  unreachable: UnreachableRow[];
};

/** Turns models into questions: the rows of a model become the options of one, stored questions and
 *  options come along, and relations and junction tables become their conditions. Throws when the
 *  config and the data don't fit together. */
export const modelsToQuestions = ({
  config: { fieldMapSet, models, questions, options },
  data,
}: ModelsToQuestionsOptions): ModelsToQuestions => {
  const source = { fieldMapSet, models, data };
  const fromModels = models.map((question) => modelToQuestion(source, question));
  const fromRows = rowsToQuestions(source, { questions, options });
  return {
    questions: [...fromModels.map(({ question }) => question), ...fromRows.questions],
    unreachable: [...fromModels.flatMap(({ unreachable }) => unreachable), ...fromRows.unreachable],
  };
};
