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

const overCapacity = answered('seats', {
  operator: 'greaterThan',
  path: 'tenant:Organization.capacity',
});
const seats = text('seats', { type: 'Int', input: 'number' });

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
    expect(form.questions.map(({ key }) => key)).toEqual(['wholesale', 'coupon', 'delivery']);
    expect(JSON.stringify(form)).not.toContain('drone');
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = [
      text('reason', { showWhen: answerIs('band', 'L7') }),
      text('band', { showWhen: isTier('internal') }),
      text('followUp', { showWhen: answered('reason', { operator: 'exists' }) }),
      text('general', { showWhen: answered('band', { operator: 'notExists' }) }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ];
    const form = build(chain, { tier: 'free' });
    expect(form.questions).toEqual([text('general', { showWhen: true })]);
    expect(form.evaluationOrder).toEqual(['general']);
  });

  test('works out what is required, from questions in any order', () => {
    const required = [
      text('a', { requiredWhen: isTier('free') }),
      text('b', { requiredWhen: answered('c', { operator: 'notExists' }) }),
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

  test('keeps only the context value an answer is compared with', () => {
    const questions = [seats, text('why', { showWhen: overCapacity })];
    const form = build(questions, { capacity: 24, tier: 'pro' });
    expect(form.context).toEqual({ 'tenant:Organization': { capacity: 24 } });
    expect(displayForm({ form, draft: { seats: 30, why: 'x' } }).answers).toEqual({
      seats: 30,
      why: 'x',
    });
    expect(displayForm({ form, draft: { seats: 24, why: 'x' } }).answers).toEqual({ seats: 24 });
  });

  test('refuses to compare an answer with an object of the context', () => {
    const showWhen = answered('why', { operator: 'equals', path: 'tenant:Organization.owner' });
    const questions = [text('why'), text('b', { showWhen })];
    expect(() => build(questions, { owner: { name: 'x', salary: 9 } })).toThrow(
      'name a field of it',
    );
  });

  test('gives the server and the browser the same context value', () => {
    const at = new Date('2026-01-01T10:00:00Z');
    const showWhen = answered('when', {
      dateOperator: 'onOrAfter',
      path: 'tenant:Organization.at',
    });
    const when = text('when', { type: 'DateTime', input: 'dateTime' });
    const form = build([when, text('why', { showWhen })], { at });
    expect(form.context).toEqual(JSON.parse(JSON.stringify(form.context)));
    const draft = { when: '2026-01-01T10:00:00Z', why: 'x' };
    expect(displayForm({ form, draft }).answers).toEqual(draft);
  });

  test('drops that value with the question that read it', () => {
    const showWhen = { all: [isTier('pro'), overCapacity] };
    expect(
      build([seats, text('why', { showWhen })], { capacity: 24, tier: 'free' }).context,
    ).toEqual({});
  });

  test('still builds when a condition looks for an option that is gone', () => {
    const questions = [
      choice('plan', { a: undefined, b: undefined }),
      text('why', { showWhen: answerIs('plan', 'retired') }),
    ];
    const form = build(questions, {});
    expect(displayForm({ form, draft: { plan: 'a', why: 'x' } }).answers).toEqual({ plan: 'a' });
  });

  test('refuses a context that is not named by map:Model', () => {
    expect(() =>
      buildForm({ definition: { id: 'form', questions: [] }, context: { user: {} } }),
    ).toThrow('name the context by map:Model');
  });
});
