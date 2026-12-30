import { groupBy, isNil, omitBy, pick, sortBy } from 'es-toolkit';
import type { FormQuestion, QuestionOption } from '../../shared/types';
import { INPUTS } from '../inputs';
import { attachedRowsToConditions } from './attachedRowsToConditions';
import { findRelationTo } from './findRelationTo';
import { listRelatedIds } from './listRelatedIds';
import { placeOnForm } from './placeOnForm';
import type { AttachedModel, FormConfig, ModelSource, UnreachableRow } from './types';

const QUESTION_COLUMNS = ['key', 'type', 'input', 'label', 'description', 'requiredWhen', 'other'];
/** What a form may say differently about a question it uses. */
const FORM_COLUMNS = ['description', 'requiredWhen'];
const OPTION_COLUMNS = ['value', 'label', 'description'];
const OPTION_INPUTS = new Set<string>(
  Object.values(INPUTS).flatMap(({ withOptions }) => withOptions),
);

const rowsToOptions = (source: ModelSource, offered: AttachedModel, questionModel: string) => {
  const { rows, unreachable } = attachedRowsToConditions(source, offered);
  const { model } = offered;
  const relation = findRelationTo({
    fieldMapSet: source.fieldMapSet,
    from: model,
    to: questionModel,
  });
  const options = rows.map(({ id, row, showWhen }) => ({
    questionId: listRelatedIds({ source, model, row, relation })[0],
    option: {
      id,
      ...omitBy(pick(row, OPTION_COLUMNS), isNil),
      ...(showWhen !== undefined && { showWhen }),
    } as QuestionOption,
  }));
  const byQuestion = groupBy(options, (each) => String(each.questionId));
  return { optionsByQuestion: new Map(Object.entries(byQuestion)), unreachable };
};

/** The questions stored as rows, with the options stored as rows of theirs. */
export const rowsToQuestions = (
  source: ModelSource,
  { questions: asked, options: offered }: Pick<FormConfig, 'questions' | 'options'>,
): { questions: FormQuestion[]; unreachable: UnreachableRow[] } => {
  if (!asked) return { questions: [], unreachable: [] };
  const { rows, unreachable } = attachedRowsToConditions(source, asked);
  const options = offered && rowsToOptions(source, offered, asked.model);
  const placed = placeOnForm(source, asked);
  const places = [...placed.keys()];
  const placeOf = (id: unknown) =>
    placed.has(String(id)) ? places.indexOf(String(id)) : places.length;

  const questions = sortBy(rows, [({ id }) => placeOf(id)]).map(({ id, row, showWhen }) => {
    const own = options?.optionsByQuestion.get(String(id))?.map(({ option }) => option);
    return {
      ...omitBy(pick(row, QUESTION_COLUMNS), isNil),
      ...omitBy(pick(placed.get(String(id)) ?? {}, FORM_COLUMNS), isNil),
      ...(showWhen !== undefined && { showWhen }),
      ...((own || OPTION_INPUTS.has(String(row.input))) && { options: own ?? [] }),
    } as FormQuestion;
  });
  return { questions, unreachable: [...unreachable, ...(options?.unreachable ?? [])] };
};
