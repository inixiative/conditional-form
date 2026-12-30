import type { Condition } from '@inixiative/json-rules';
import type { FormDefinition } from '../src';

const answerIs = (questionId: string, ...values: (string | boolean)[]): Condition => ({
  field: 'answers',
  arrayOperator: 'any',
  condition: {
    all: [
      { field: 'question.id', operator: 'equals', value: questionId },
      { field: 'value', operator: 'in', value: values },
    ],
  },
});

const isPro: Condition = { field: 'tenant:Organization.tier', operator: 'equals', value: 'pro' };

export const shippingForm: FormDefinition = {
  id: 'shipping',
  questions: [
    {
      questionId: 'instructions',
      kind: 'text',
      label: 'Instructions for the driver',
      description: 'Goes away when "Leave it with a neighbor", further down, is ticked.',
      showWhen: answerIs('neighbor', false),
    },
    {
      questionId: 'country',
      kind: 'choice',
      label: 'Country',
      requiredWhen: true,
      options: [
        { optionId: 'US', label: 'United States (three ways to deliver)' },
        { optionId: 'FR', label: 'France (one way)' },
        { optionId: 'AQ', label: 'Antarctica (none)' },
      ],
    },
    {
      questionId: 'delivery',
      kind: 'choice',
      label: 'Delivery',
      requiredWhen: true,
      options: [
        { optionId: 'post', label: 'Post', showWhen: answerIs('country', 'US', 'FR') },
        { optionId: 'express', label: 'Express', showWhen: answerIs('country', 'US') },
        {
          optionId: 'courier',
          label: 'Private courier (pro organizations)',
          showWhen: { all: [isPro, answerIs('country', 'US')] },
        },
      ],
    },
    {
      questionId: 'postcode',
      kind: 'text',
      label: 'Postcode',
      showWhen: answerIs('delivery', 'post'),
      requiredWhen: true,
    },
    { questionId: 'neighbor', kind: 'boolean', label: 'Leave it with a neighbor' },
    {
      questionId: 'neighborName',
      kind: 'text',
      label: "Neighbor's name",
      showWhen: answerIs('neighbor', true),
      requiredWhen: true,
    },
    { questionId: 'terms', kind: 'boolean', label: 'I agree to the terms', requiredWhen: true },
  ],
};
