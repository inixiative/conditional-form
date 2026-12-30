import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';
import { mapTests } from '../shared/mapTests';
import type { BuiltForm, ComposedQuestion } from '../shared/types';
import { composeForm } from './composeForm';
import { keepQuestion } from './keepQuestion';
import { listAnswersRead } from './listAnswersRead';
import { orderQuestions } from './orderQuestions';
import { pickComparedContext } from './pickComparedContext';
import { refuseContextInList } from './refuseContextInList';
import type { Form } from './types';

export type BuildFormOptions = {
  form: Form;
  /** Who the form is for, by `map:Model`: `{ 'actor:User': user }`. */
  context: Readonly<Record<string, unknown>>;
  /** `now` defaults to the current time. */
  checkOptions?: CheckOptions;
};

/** Builds one person's form. Every test of the context alone is replaced by its result, and what
 *  those results rule out is left out, with whatever depends only on it. */
export const buildForm = ({ form, context, checkOptions }: BuildFormOptions): BuiltForm => {
  const misnamed = Object.keys(context).find((name) => !name.includes(':'));
  if (misnamed !== undefined)
    throw new Error(`name the context by map:Model (actor:User), not ${misnamed}`);

  const asked = composeForm(form);
  const options = { now: new Date(), ...checkOptions };
  const kept = new Map<string, ComposedQuestion>();
  const apply = (condition: Condition) =>
    mapTests(condition, (test) => {
      if (listAnswersRead(test, kept.keys()).length === 0)
        return check(test, context, options) === true;
      refuseContextInList(test);
      return test;
    });

  for (const each of orderQuestions(asked)) {
    const question = keepQuestion(each, apply);
    if (question) kept.set(question.key, question);
  }
  const questions = asked.flatMap(({ key }): ComposedQuestion[] => {
    const question = kept.get(key);
    if (!question) return [];
    if (question.requiredWhen === undefined) return [question];
    return [{ ...question, requiredWhen: apply(question.requiredWhen) }];
  });
  return {
    id: form.id,
    questions,
    evaluationOrder: [...kept.keys()],
    context: pickComparedContext(questions, context),
  };
};
