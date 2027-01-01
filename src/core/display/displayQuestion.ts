import { omit } from 'es-toolkit';
import { findDefault } from '../shared/findDefault';
import { isEmpty } from '../shared/isEmpty';
import type { ComposedQuestion } from '../shared/types';
import { resolveAnswer } from './resolveAnswer';
import type { DisplayedOption, DisplayedQuestion, Holds } from './types';

/** A question with its answer, and whether it is drawn. One with a default is drawn only while it is
 *  asked again. Until then the default is the answer, whatever was entered. It is too while what was
 *  entered isn't offered, but not once the person has cleared it. */
export const displayQuestion = (
  question: ComposedQuestion,
  draft: unknown,
  holds: Holds,
): DisplayedQuestion => {
  const { type, conditions, reask } = question;
  const rest = omit(question, ['conditions', 'required', 'default', 'reask', 'options']);
  if (!holds(conditions)) {
    const none = question.options && { options: [] };
    return { ...rest, status: 'hidden', value: undefined, required: false, ...none };
  }
  const options = question.options
    ?.filter((option) => holds(option.conditions))
    .map(({ conditions: _, ...option }): DisplayedOption => option);
  const fallback = findDefault(question, options);
  const usesDefault = !isEmpty(fallback) && !holds(reask);
  const isGone =
    options && !isEmpty(draft) && isEmpty(resolveAnswer(question, options, draft).value);
  const isDefault = usesDefault || draft === undefined || isGone;
  const resolved = resolveAnswer(question, options, isDefault ? fallback : draft);

  const { value } = resolved;
  const status = usesDefault ? 'automatic' : resolved.status;
  const required = status === 'shown' && holds(question.required);
  const unticked = type === 'Boolean' && value === false;
  const missing = required && (unticked || isEmpty(value));
  const issue = resolved.issue ?? (missing ? 'required' : undefined);
  return { ...rest, ...resolved, status, required, ...(issue && { issue }) };
};
