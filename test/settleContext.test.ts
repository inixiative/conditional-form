import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { compileForm, type FormQuestion, resolveForm, settleContext } from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, text } from './fixtures';

const isTier = (value: string) => organizationIs('tier', value);

const compiled = (questions: FormQuestion[]) => compileForm({ id: 'form', questions });

describe('settleContext', () => {
  const form = compiled([
    checkbox('wholesale'),
    text('secret', { showWhen: isTier('internal') }),
    text('discount', { showWhen: { all: [isTier('pro'), answerIs('wholesale', true)] } }),
    text('coupon', { showWhen: { any: [isTier('free'), answerIs('wholesale', true)] } }),
    choice('delivery', { post: undefined, courier: isTier('pro'), drone: isTier('internal') }),
  ]);

  for (const tier of ['pro', 'free', 'internal'])
    test(`gives the page the server's result without the context (${tier})`, () => {
      const context = { 'tenant:Organization': { tier } };
      const settled = settleContext({ form, context });
      expect(JSON.stringify(settled)).not.toContain('Organization');
      for (const wholesale of [true, false]) {
        const draft = { wholesale, secret: 's', discount: 'd', coupon: 'c', delivery: 'courier' };
        expect(resolveForm({ form: settled, draft }).answers).toEqual(
          resolveForm({ form, draft, context }).answers,
        );
      }
    });

  test('leaves out what can never show', () => {
    const settled = settleContext({ form, context: { 'tenant:Organization': { tier: 'free' } } });
    expect(settled.questions.map(({ questionId }) => questionId)).toEqual([
      'wholesale',
      'coupon',
      'delivery',
    ]);
    expect(JSON.stringify(settled)).not.toContain('drone');
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = compiled([
      text('reason', { showWhen: answerIs('band', 'L7') }),
      text('band', { showWhen: isTier('internal') }),
      text('followUp', { showWhen: answered('reason', { operator: 'exists' }) }),
      text('general', { showWhen: answered('band', { operator: 'exists' }, 'none') }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ]);
    const context = { 'tenant:Organization': { tier: 'free' } };
    const settled = settleContext({ form: chain, context });
    expect(settled.questions).toEqual([
      { questionId: 'general', kind: 'text', label: 'general', showWhen: true },
    ]);
    expect(settled.evaluationOrder).toEqual(['general']);
  });

  test('settles what is required, from questions in any order', () => {
    const required = compiled([
      text('a', { requiredWhen: isTier('free') }),
      text('b', { requiredWhen: answered('c', { operator: 'exists' }, 'none') }),
      text('c', { showWhen: isTier('internal') }),
    ]);
    const context = { 'tenant:Organization': { tier: 'free' } };
    expect(
      settleContext({ form: required, context }).questions.map(({ requiredWhen }) => requiredWhen),
    ).toEqual([true, true]);
  });

  const lapsed = {
    field: 'tenant:Organization.trialEndsOn',
    dateOperator: 'before',
    value: '2026-01-01',
  } as Condition;
  const noTrial = organizationIs('trialEndsOn', '');
  const guarded: Record<string, FormQuestion> = {
    'an untaken branch': text('b', { showWhen: { if: noTrial, then: true, else: lapsed } }),
    'an arm after a true one': text('b', { showWhen: { any: [noTrial, lapsed] } }),
    'a hidden question, its options': choice('b', { x: lapsed }, { showWhen: isTier('pro') }),
    'a hidden question, its requirement': text('b', {
      showWhen: isTier('pro'),
      requiredWhen: lapsed,
    }),
  };
  for (const [name, question] of Object.entries(guarded))
    test(`does not run a test the form guards: ${name}`, () => {
      const guardedForm = compiled([question]);
      const context = { 'tenant:Organization': { tier: 'free', trialEndsOn: '' } };
      const draft = { b: 'x' };
      expect(
        resolveForm({ form: settleContext({ form: guardedForm, context }), draft }).answers,
      ).toEqual(resolveForm({ form: guardedForm, draft, context }).answers);
    });

  test('refuses one test that compares an answer with the context', () => {
    const overLimit = answered('spend', {
      operator: 'greaterThan',
      path: 'tenant:Organization.limit',
    } as never);
    const mixed = compiled([
      { questionId: 'spend', kind: 'number', label: 'Spend' },
      text('approver', { showWhen: overLimit }),
    ]);
    expect(() =>
      settleContext({ form: mixed, context: { 'tenant:Organization': { limit: 5 } } }),
    ).toThrow('compares an answer with the context');
  });
});
