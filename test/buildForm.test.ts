import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { buildForm, type ComposedQuestion } from '../src';
import { answered, answerIs, checkbox, choice, formOf, organizationIs, text } from './fixtures';

const isTier = (value: string) => organizationIs('tier', value);
const build = (questions: ComposedQuestion[], organization: Record<string, unknown>) =>
  buildForm({ form: formOf(questions), context: { 'tenant:Organization': organization } });
const keysOf = (questions: ComposedQuestion[], organization: Record<string, unknown> = {}) =>
  build(questions, organization).questions.map(({ key }) => key);

const seats = text('seats', { type: 'Int', input: 'number' });
const overCapacity = answered('seats', {
  operator: 'greaterThan',
  path: 'tenant:Organization.capacity',
});

describe('buildForm', () => {
  const wholesale = answerIs('wholesale', true);
  const questions = [
    checkbox('wholesale'),
    text('secret', { showWhen: isTier('internal') }),
    text('discount', { showWhen: { all: [isTier('pro'), wholesale] } }),
    text('coupon', { showWhen: { any: [isTier('free'), wholesale] } }),
    choice('delivery', { post: undefined, courier: isTier('pro'), drone: isTier('internal') }),
  ];

  test('keeps what one organization can have, and not a trace of why', () => {
    const form = build(questions, { tier: 'pro' });
    expect(form.questions).toEqual([
      checkbox('wholesale'),
      text('discount', { showWhen: { all: [wholesale] } }),
      text('coupon', { showWhen: { any: [wholesale] } }),
      choice('delivery', { post: undefined, courier: true }),
    ]);
    expect(form.context).toEqual({});
    expect(keysOf(questions, { tier: 'free' })).toEqual(['wholesale', 'coupon', 'delivery']);
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = [
      text('reason', { showWhen: answerIs('band', 'L7') }),
      text('band', { showWhen: isTier('internal') }),
      text('followUp', { showWhen: answered('reason', { operator: 'exists' }) }),
      text('general', { showWhen: answered('band', { operator: 'notExists' }) }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ];
    expect(build(chain, { tier: 'free' })).toMatchObject({
      questions: [text('general', { showWhen: true })],
      evaluationOrder: ['general'],
    });
  });

  test('counts a question this form does not ask as unanswered', () => {
    expect(
      keysOf([
        text('a', { showWhen: answerIs('elsewhere', 'x') }),
        text('b', { showWhen: answered('elsewhere', { operator: 'notExists' }) }),
      ]),
    ).toEqual(['b']);
  });

  test('waits for an answer that a condition reads into, or reads the object around', () => {
    const rules = answered('rules', { operator: 'exists' });
    const start = answered('days.0', { dateOperator: 'after', value: '2026-01-01' });
    const reading = [
      text('rules.max'),
      text('days', { type: 'DateRange' }),
      text('a', { showWhen: rules }),
      text('b', { showWhen: start }),
    ];
    expect(build(reading, {}).questions).toEqual(reading);
  });

  test('reads the clock it is given', () => {
    const showWhen = answered('tenant:Organization.since', {
      dateOperator: 'before',
      value: { ago: { days: 3 } },
    });
    const at = (now?: string) =>
      buildForm({
        form: formOf([text('a', { showWhen })]),
        context: { 'tenant:Organization': { since: '2020-01-01' } },
        ...(now && { checkOptions: { now: new Date(now) } }),
      }).questions.length;
    expect([at(), at('2020-01-02T00:00:00Z')]).toEqual([1, 0]);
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

  test('works questions out after the ones that decide them, and shows them where they were', () => {
    const later = [
      choice('size', { s: undefined, xl: answerIs('fit.tall', true) }),
      text('why', { showWhen: answerIs('size', 'xl') }),
      checkbox('fit.tall'),
    ];
    const form = build(later, {});
    expect(form.questions.map(({ key }) => key)).toEqual(['size', 'why', 'fit.tall']);
    expect(form.evaluationOrder).toEqual(['fit.tall', 'size', 'why']);
  });

  test('refuses questions that decide each other, but not ones that require each other', () => {
    const [a, b] = [answerIs('a', 'x'), answerIs('b', 'x')];
    expect(() => build([choice('a', { x: b }), text('b', { showWhen: a })], {})).toThrow(
      'questions decide each other: a reads b reads a',
    );
    expect(keysOf([text('a', { requiredWhen: b }), text('b', { requiredWhen: a })])).toEqual([
      'a',
      'b',
    ]);
  });

  const lapsed = answered('tenant:Organization.trialEndsOn', {
    dateOperator: 'before',
    value: '2026-01-01',
  });
  const noTrial = organizationIs('trialEndsOn', '');
  const guarded: Record<string, [ComposedQuestion, string[]]> = {
    'an untaken branch': [
      text('b', { showWhen: { if: noTrial, then: true, else: lapsed } }),
      ['b'],
    ],
    'an arm after a true one': [text('b', { showWhen: { any: [noTrial, lapsed] } }), ['b']],
    'the options of a hidden question': [choice('b', { x: lapsed }, { showWhen: false }), []],
    'the requirement of one': [text('b', { showWhen: false, requiredWhen: lapsed }), []],
  };
  for (const [name, [question, kept]] of Object.entries(guarded))
    test(`does not run a test the form guards: ${name}`, () => {
      expect(keysOf([question], { trialEndsOn: '' })).toEqual(kept);
    });
});

describe('what reaches the browser', () => {
  test('is only the context value an answer is compared with', () => {
    const questions = [seats, text('why', { showWhen: overCapacity })];
    expect(build(questions, { capacity: 24, tier: 'pro' })).toMatchObject({
      questions,
      context: { 'tenant:Organization': { capacity: 24 } },
    });
  });

  test('is nothing once the question that read it is left out', () => {
    const showWhen = { all: [isTier('pro'), overCapacity] };
    const form = build([seats, text('why', { showWhen })], { capacity: 24, tier: 'free' });
    expect(form.context).toEqual({});
  });

  test('is the same value the server has', () => {
    const at = new Date('2026-01-01T10:00:00Z');
    const showWhen = answered('when', { dateOperator: 'after', path: 'tenant:Organization.at' });
    const form = build([text('when', { type: 'DateTime' }), text('why', { showWhen })], { at });
    expect(form).toEqual(JSON.parse(JSON.stringify(form)));
  });

  const picksRestricted = answered('tags', {
    arrayOperator: 'any',
    condition: { field: '$', operator: 'in', path: '$$.tenant:Organization.restricted' },
  });
  const tags = text('tags', { type: 'String[]' });

  test('is a list, when each pick is compared with it', () => {
    const form = build([tags, text('why', { showWhen: picksRestricted })], { restricted: ['x'] });
    expect(form.context).toEqual({ 'tenant:Organization': { restricted: ['x'] } });
  });

  const owner = { name: 'x', salary: 9 };
  const isPaidWell = {
    field: '$$.tenant:Organization.owner.salary',
    operator: 'greaterThan',
    value: 5,
  };
  const isX = { field: '$', operator: 'equals', value: 'x' };
  const refused: Record<string, [Condition, string]> = {
    'a whole record': [
      answered('why', { operator: 'equals', path: 'tenant:Organization.owner' }),
      'name a field of it',
    ],
    'a list of the context': [
      answered('tenant:Organization.owners', {
        arrayOperator: 'any',
        condition: { field: 'name', operator: 'equals', path: 'why' },
      }),
      'by itself',
    ],
    'a total of the context': [
      answered('tenant:Organization.owners', {
        aggregate: { mode: 'sum', field: 'salary' },
        operator: 'greaterThan',
        path: 'why',
      }),
      'by itself',
    ],
    'what a list test reads by itself': [
      answered('tags', { arrayOperator: 'any', condition: { all: [isX, isPaidWell] } }),
      'by itself',
    ],
    'what the filter of a list reads by itself': [
      answered('tags', { arrayOperator: 'any', filter: isPaidWell, condition: isX }),
      'by itself',
    ],
  };
  for (const [name, [requiredWhen, message]] of Object.entries(refused))
    test(`is never ${name}`, () => {
      const questions = [text('why'), tags, text('b', { requiredWhen })];
      expect(() => build(questions, { owner, owners: [owner] })).toThrow(message);
    });

  test('comes from a context named by map:Model', () => {
    expect(() => buildForm({ form: formOf([]), context: { user: {} } })).toThrow(
      'name the context by map:Model',
    );
  });
});
