import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { buildForm, type ComposedQuestion } from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, text } from './fixtures';

const isTier = (value: string) => organizationIs('tier', value);
const build = (questions: ComposedQuestion[], organization: Record<string, unknown>) =>
  buildForm({ questions, context: { 'tenant:Organization': organization } });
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
    text('secret', { conditions: isTier('internal') }),
    text('discount', { conditions: { all: [isTier('pro'), wholesale] } }),
    text('coupon', { conditions: { any: [isTier('free'), wholesale] } }),
    choice('delivery', { post: undefined, courier: isTier('pro'), drone: isTier('internal') }),
  ];

  test('keeps what one organization can have, and not a trace of why', () => {
    const form = build(questions, { tier: 'pro' });
    expect(form.questions).toEqual([
      checkbox('wholesale'),
      text('discount', { conditions: { all: [wholesale] } }),
      text('coupon', { conditions: { any: [wholesale] } }),
      choice('delivery', { post: undefined, courier: true }),
    ]);
    expect(form.context).toEqual({});
    expect(keysOf(questions, { tier: 'free' })).toEqual(['wholesale', 'coupon', 'delivery']);
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = [
      text('reason', { conditions: answerIs('band', 'L7') }),
      text('band', { conditions: isTier('internal') }),
      text('followUp', { conditions: answered('reason', { operator: 'exists' }) }),
      text('general', { conditions: answered('band', { operator: 'notExists' }) }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ];
    expect(build(chain, { tier: 'free' })).toMatchObject({
      questions: [text('general', { conditions: true })],
      evaluationOrder: ['general'],
    });
  });

  test('counts a question this form does not ask as unanswered', () => {
    expect(
      keysOf([
        text('a', { conditions: answerIs('elsewhere', 'x') }),
        text('b', { conditions: answered('elsewhere', { operator: 'notExists' }) }),
      ]),
    ).toEqual(['b']);
  });

  test('waits for an answer that a condition reads into, or reads the object around', () => {
    const rules = answered('rules', { operator: 'exists' });
    const start = answered('days.0', { dateOperator: 'after', value: '2026-01-01' });
    const reading = [
      text('rules.max'),
      text('days', { type: 'DateTime[]', input: 'range' }),
      text('a', { conditions: rules }),
      text('b', { conditions: start }),
    ];
    expect(build(reading, {}).questions).toEqual(reading);
  });

  test('reads the clock it is given', () => {
    const conditions = answered('tenant:Organization.since', {
      dateOperator: 'before',
      value: { ago: { days: 3 } },
    });
    const at = (now?: string) =>
      buildForm({
        questions: [text('a', { conditions })],
        context: { 'tenant:Organization': { since: '2020-01-01' } },
        ...(now && { checkOptions: { now: new Date(now) } }),
      }).questions.length;
    expect([at(), at('2020-01-02T00:00:00Z')]).toEqual([1, 0]);
  });

  test('works out what is required, from questions in any order', () => {
    const required = [
      text('a', { required: isTier('free') }),
      text('b', { required: answered('c', { operator: 'notExists' }) }),
      text('c', { conditions: isTier('internal') }),
    ];
    const form = build(required, { tier: 'free' });
    expect(form.questions.map(({ required }) => required)).toEqual([true, true]);
  });

  test('works questions out after the ones that decide them, and shows them where they were', () => {
    const later = [
      choice('size', { s: undefined, xl: answerIs('fit.tall', true) }),
      text('why', { conditions: answerIs('size', 'xl') }),
      checkbox('fit.tall'),
    ];
    const form = build(later, {});
    expect(form.questions.map(({ key }) => key)).toEqual(['size', 'why', 'fit.tall']);
    expect(form.evaluationOrder).toEqual(['fit.tall', 'size', 'why']);
  });

  test('refuses questions that decide each other, but not ones that require each other', () => {
    const [a, b] = [answerIs('a', 'x'), answerIs('b', 'x')];
    expect(() => build([choice('a', { x: b }), text('b', { conditions: a })], {})).toThrow(
      'questions decide each other: a reads b reads a',
    );
    expect(keysOf([text('a', { required: b }), text('b', { required: a })])).toEqual(['a', 'b']);
  });

  const lapsed = answered('tenant:Organization.trialEndsOn', {
    dateOperator: 'before',
    value: '2026-01-01',
  });
  const noTrial = organizationIs('trialEndsOn', '');
  const guarded: Record<string, [ComposedQuestion, string[]]> = {
    'an untaken branch': [
      text('b', { conditions: { if: noTrial, then: true, else: lapsed } }),
      ['b'],
    ],
    'an arm after a true one': [text('b', { conditions: { any: [noTrial, lapsed] } }), ['b']],
    'the options of a hidden question': [choice('b', { x: lapsed }, { conditions: false }), []],
    'when to ask one again': [text('b', { conditions: false, reask: lapsed }), []],
    'the requirement of one': [text('b', { conditions: false, required: lapsed }), []],
  };
  for (const [name, [question, kept]] of Object.entries(guarded))
    test(`does not run a test the form guards: ${name}`, () => {
      expect(keysOf([question], { trialEndsOn: '' })).toEqual(kept);
    });
});

describe('a default', () => {
  const department = choice('department', { sales: undefined, people: undefined });
  const team = choice('team', {
    audit: answerIs('department', 'sales'),
    payroll: answerIs('department', 'people'),
  });
  const why = text('why', { conditions: answerIs('department', 'people') });
  const teams = (rest: Partial<ComposedQuestion>, organization = {}) =>
    build([why, team, { ...department, ...rest }], organization).questions.filter(
      ({ key }) => key !== 'department',
    );

  test('is an answer already, so what it rules out never reaches the browser', () => {
    expect(teams({ default: 'sales' })).toEqual([choice('team', { audit: undefined })]);
  });

  test('is not while the question may be asked again, or may not apply', () => {
    const later = { default: 'sales', reask: answerIs('other', 'x') };
    const other = text('other');
    expect(build([department, team, other], {}).questions).toEqual([department, team, other]);
    expect(build([{ ...department, ...later }, team, other], {}).questions).toContainEqual(team);
    expect(teams({ default: 'sales', reask: true })).toEqual([why, team]);
    expect(teams({ default: 'sales', reask: isTier('pro') }, { tier: 'pro' })).toEqual([why, team]);
    expect(teams({ default: 'sales', reask: isTier('pro') }, { tier: 'free' })).toHaveLength(1);
  });

  test('is not when it is no option, or nothing at all', () => {
    expect(teams({ default: 'gone' })).toEqual([why, team]);
    const list = { type: 'String[]', input: 'multiSelect', default: [] } as const;
    expect(teams(list)).toEqual([why, team]);
  });

  test('counts with one that is inside the same object', () => {
    const both = answered('fit', { operator: 'exists' });
    const questions = [
      text('fit.a', { default: 'x' }),
      text('fit.b'),
      text('c', { conditions: both }),
    ];
    expect(build(questions, {}).questions).toEqual(questions);
  });
});

describe('what reaches the browser', () => {
  test('is only the context value an answer is compared with', () => {
    const questions = [seats, text('why', { conditions: overCapacity })];
    expect(build(questions, { capacity: 24, tier: 'pro' })).toMatchObject({
      questions,
      context: { 'tenant:Organization': { capacity: 24 } },
    });
  });

  test('is nothing once the question that read it is left out', () => {
    const conditions = { all: [isTier('pro'), overCapacity] };
    const form = build([seats, text('why', { conditions })], { capacity: 24, tier: 'free' });
    expect(form.context).toEqual({});
  });

  test('is the same value the server has', () => {
    const at = new Date('2026-01-01T10:00:00Z');
    const conditions = answered('when', { dateOperator: 'after', path: 'tenant:Organization.at' });
    const form = build([text('when', { type: 'DateTime' }), text('why', { conditions })], { at });
    expect(form).toEqual(JSON.parse(JSON.stringify(form)));
  });

  const picksRestricted = answered('tags', {
    arrayOperator: 'any',
    condition: { field: '$', operator: 'in', path: '$$.tenant:Organization.restricted' },
  });
  const tags = text('tags', { type: 'String[]' });

  test('is a list, when each pick is compared with it', () => {
    const form = build([tags, text('why', { conditions: picksRestricted })], { restricted: ['x'] });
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
  for (const [name, [required, message]] of Object.entries(refused))
    test(`is never ${name}`, () => {
      const questions = [text('why'), tags, text('b', { required })];
      expect(() => build(questions, { owner, owners: [owner] })).toThrow(message);
    });

  test('comes from a context named by map:Model', () => {
    expect(() => buildForm({ questions: [], context: { user: {} } })).toThrow(
      'name the context by map:Model',
    );
  });
});
