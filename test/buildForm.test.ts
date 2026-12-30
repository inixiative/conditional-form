import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { buildForm, displayForm, type FormQuestion } from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, text } from './fixtures';

const isTier = (value: string) => organizationIs('tier', value);

const build = (questions: FormQuestion[], organization: Record<string, unknown>) =>
  buildForm({
    definition: { id: 'form', questions },
    context: { 'tenant:Organization': organization },
  });

describe('buildForm', () => {
  const questions = [
    checkbox('wholesale'),
    text('secret', { showWhen: isTier('internal') }),
    text('discount', { showWhen: { all: [isTier('pro'), answerIs('wholesale', true)] } }),
    text('coupon', { showWhen: { any: [isTier('free'), answerIs('wholesale', true)] } }),
    choice('delivery', { post: undefined, courier: isTier('pro'), drone: isTier('internal') }),
  ];

  const kept: Record<string, object> = {
    pro: { wholesale: false, delivery: 'courier' },
    free: { wholesale: false, coupon: 'c', delivery: 'post' },
    internal: { wholesale: false, secret: 's' },
  };
  for (const [tier, answers] of Object.entries(kept))
    test(`keeps what one organization can have, and not a trace of its tier (${tier})`, () => {
      const form = build(questions, { tier });
      expect(JSON.stringify(form)).not.toContain('Organization');
      const draft = { secret: 's', discount: 'd', coupon: 'c', delivery: 'courier' };
      expect(displayForm({ form, draft }).answers).toEqual(answers as never);
    });

  test('leaves out what can never show', () => {
    const form = build(questions, { tier: 'free' });
    expect(form.questions.map(({ questionId }) => questionId)).toEqual([
      'wholesale',
      'coupon',
      'delivery',
    ]);
    expect(JSON.stringify(form)).not.toContain('drone');
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = [
      text('reason', { showWhen: answerIs('band', 'L7') }),
      text('band', { showWhen: isTier('internal') }),
      text('followUp', { showWhen: answered('reason', { operator: 'exists' }) }),
      text('general', { showWhen: answered('band', { operator: 'exists' }, 'none') }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ];
    const form = build(chain, { tier: 'free' });
    expect(form.questions).toEqual([
      { questionId: 'general', kind: 'text', label: 'general', showWhen: true },
    ]);
    expect(form.evaluationOrder).toEqual(['general']);
  });

  test('works out what is required, from questions in any order', () => {
    const required = [
      text('a', { requiredWhen: isTier('free') }),
      text('b', { requiredWhen: answered('c', { operator: 'exists' }, 'none') }),
      text('c', { showWhen: isTier('internal') }),
    ];
    const form = build(required, { tier: 'free' });
    expect(form.questions.map(({ requiredWhen }) => requiredWhen)).toEqual([true, true]);
  });

  const lapsed = {
    field: 'tenant:Organization.trialEndsOn',
    dateOperator: 'before',
    value: '2026-01-01',
  } as Condition;
  const noTrial = organizationIs('trialEndsOn', '');
  const guarded: Record<string, [FormQuestion, object]> = {
    'an untaken branch': [
      text('b', { showWhen: { if: noTrial, then: true, else: lapsed } }),
      { b: 'x' },
    ],
    'an arm after a true one': [text('b', { showWhen: { any: [noTrial, lapsed] } }), { b: 'x' }],
    'a hidden question, its options': [choice('b', { x: lapsed }, { showWhen: isTier('pro') }), {}],
    'a hidden question, its requirement': [
      text('b', { showWhen: isTier('pro'), requiredWhen: lapsed }),
      {},
    ],
  };
  for (const [name, [question, answers]] of Object.entries(guarded))
    test(`does not run a test the form guards: ${name}`, () => {
      const form = build([question], { tier: 'free', trialEndsOn: '' });
      expect(displayForm({ form, draft: { b: 'x' } }).answers).toEqual(answers as never);
    });
});
