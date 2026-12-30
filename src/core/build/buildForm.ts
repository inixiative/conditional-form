import { type CheckOptions, type Condition, check } from '@inixiative/json-rules';
import type { BuiltForm, ComposedQuestion } from '../shared/types';
import { composeForm } from './composeForm';
import { keepQuestion } from './keepQuestion';
import { listAnswersRead } from './listAnswersRead';
import { mapTests } from './mapTests';
import { orderQuestions } from './orderQuestions';
import { pickComparedContext } from './pickComparedContext';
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

  const { id, questions: asked } = composeForm(form);
  const order = orderQuestions(asked);
  const options = { now: new Date(), ...checkOptions };
  const byKey = new Map(asked.map((question) => [question.key, question]));
  const open = new Set(order);
  const apply = (condition: Condition) =>
    mapTests(condition, (test) =>
      listAnswersRead(test, open).length > 0 ? test : check(test, context, options) === true,
    );

  for (const key of order) {
    const question = keepQuestion(byKey.get(key) as ComposedQuestion, apply);
    if (question) byKey.set(key, question);
    else open.delete(key);
  }

  const questions = asked
    .filter(({ key }) => open.has(key))
    .map(({ key }): ComposedQuestion => {
      const question = byKey.get(key) as ComposedQuestion;
      if (question.requiredWhen === undefined) return question;
      return { ...question, requiredWhen: apply(question.requiredWhen) };
    });
  return {
    id,
    questions,
    evaluationOrder: [...open],
    context: pickComparedContext(questions, context),
  };
};
