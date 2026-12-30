import { isOfType } from '../shared/isOfType';
import type { FormQuestion } from '../shared/types';
import { singleTypeOf } from '../shared/typeTraits';
import { INPUTS } from './inputs';
import type { FormDefinition } from './types';

const KEY = /^(?!\d+(\.|$))[\w$-]+(\.(?!\d+(\.|$))[\w$-]+)*$/;

/** What is wrong with a question itself, its conditions aside. */
export const findQuestionProblems = (
  question: FormQuestion,
  customInputs: FormDefinition['customInputs'] = {},
): string[] => {
  const { key, type, input, options, other } = question;
  if (!KEY.test(key) || key.split('.').includes('__proto__'))
    return ['its key must be names joined by dots, such as configuration.rounds'];
  if (!Object.hasOwn(INPUTS, type)) return [`${type} is not a type of answer`];

  const problems: string[] = [];
  if (other) problems.push('only a String or String[] question with options can offer other');
  const suited = INPUTS[type][options ? 'withOptions' : 'withoutOptions'] as readonly string[];
  const isCustom = Object.hasOwn(customInputs, input) && customInputs[input]?.includes(type);
  if (!suited.includes(input) && !isCustom)
    problems.push(
      `${input} can't enter a ${type} ${options ? 'with' : 'without'} options${suited.length > 0 ? `; use ${suited.join(' or ')}` : ''}`,
    );
  for (const { value } of options ?? [])
    if (!isOfType(singleTypeOf(type), value))
      problems.push(`option ${JSON.stringify(value)} is not a ${singleTypeOf(type)}`);
  return problems;
};
