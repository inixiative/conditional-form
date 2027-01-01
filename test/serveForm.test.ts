import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import {
  type ComposedQuestion,
  displayForm,
  type Question,
  type ServeFormOptions,
  serveForm,
} from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, several, text } from './fixtures';

const isTier = (value: string) => organizationIs('tier', value);
const serve = (questions: Question[], organization: Record<string, unknown>) =>
  serveForm({ questions, context: { Organization: organization } });
const keysOf = (questions: Question[], organization: Record<string, unknown> = {}) =>
  serve(questions, organization).questions.map(({ key }) => key);

const seats = text('seats', { type: 'Int', input: 'number' });
const overCapacity = answered('seats', {
  operator: 'greaterThan',
  path: 'context:Organization.capacity',
});

describe('serveForm', () => {
  const wholesale = answerIs('wholesale', true);
  const questions = [
    checkbox('wholesale'),
    text('secret', { conditions: isTier('internal') }),
    text('discount', { conditions: { all: [isTier('pro'), wholesale] } }),
    text('coupon', { conditions: { any: [isTier('free'), wholesale] } }),
    choice('delivery', { post: undefined, courier: isTier('pro'), drone: isTier('internal') }),
  ];

  test('keeps what one organization can have, and not a trace of why', () => {
    const form = serve(questions, { tier: 'pro' });
    expect(form.questions).toEqual([
      checkbox('wholesale'),
      text('discount', { conditions: wholesale }),
      text('coupon', { conditions: wholesale }),
      choice('delivery', { post: undefined, courier: true }),
    ]);
    expect(keysOf(questions, { tier: 'free' })).toEqual(['wholesale', 'coupon', 'delivery']);
  });

  test('leaves out what depends only on what was left out', () => {
    const chain = [
      text('band', { conditions: isTier('internal') }),
      text('reason', { conditions: answerIs('band', 'L7') }),
      text('followUp', { conditions: answered('reason', { operator: 'exists' }) }),
      text('general', { conditions: answered('band', { operator: 'notExists' }) }),
      choice('plan', { a: isTier('internal'), b: answerIs('band', 'L7') }),
    ];
    expect(serve(chain, { tier: 'free' })).toEqual({ questions: [text('general')] });
  });

  test('counts a question this form does not ask as unanswered', () => {
    expect(
      keysOf([
        text('a', { conditions: answerIs('elsewhere', 'x') }),
        text('b', { conditions: answered('elsewhere', { operator: 'notExists' }) }),
      ]),
    ).toEqual(['b']);
  });

  test('counts what is inside a question it does not ask as unanswered too', () => {
    const exists = (key: string) => answered(key, { operator: 'exists' });
    const conditions = { any: [exists('days.0'), exists('days'), exists('fit.size')] };
    expect(keysOf([text('fit.color'), text('why', { conditions })])).toEqual(['fit.color']);
  });

  test('waits for an answer that a condition reads into', () => {
    const start = answered('days.0', { dateOperator: 'after', value: '2026-01-01' });
    const days = text('days', { type: 'DateTime[]', input: 'range' });
    const questions = [days, text('why', { conditions: start })];
    expect(serve(questions, {}).questions).toEqual(questions);
  });

  test('refuses a form that validateForm refuses', () => {
    const questions = [text('why', { conditions: answerIs('size', 's') }), text('size')];
    expect(() => keysOf(questions)).toThrow('why reads size, which is not above it');
  });

  test('takes a stored form too', () => {
    const question = { key: 'a', type: 'String', input: 'text', label: 'a' };
    const formQuestions = [
      {
        position: 2,
        question: { ...question, key: 'b', label: 'b' },
        conditions: answerIs('a', 'x'),
      },
      { position: 1, question, conditions: isTier('pro') },
    ];
    const inTier = (tier: string) =>
      serveForm({ form: { formQuestions }, context: { Organization: { tier } } }).questions;
    expect(inTier('pro')).toEqual([text('a'), text('b', { conditions: answerIs('a', 'x') })]);
    expect(inTier('free')).toEqual([]);
  });

  test('reads the clock it is given', () => {
    const conditions = answered('context:Organization.since', {
      dateOperator: 'before',
      value: { ago: { days: 3 } },
    });
    const at = (now?: string) =>
      serveForm({
        questions: [text('a', { conditions })],
        context: { Organization: { since: '2020-01-01' } },
        ...(now && { now: new Date(now) }),
      }).questions.length;
    expect([at(), at('2020-01-02T00:00:00Z')]).toEqual([1, 0]);
  });

  test('works out what is required', () => {
    const required = [
      text('a', { required: isTier('free') }),
      text('c', { conditions: isTier('internal') }),
      text('b', { required: answered('c', { operator: 'notExists' }) }),
    ];
    const form = serve(required, { tier: 'free' });
    expect(form.questions.map(({ required }) => required)).toEqual([true, true]);
  });

  test('of several answers is in the order of the options, as the browser has it', () => {
    const list = { type: 'String[]', input: 'multiSelect', default: ['m', 's'] } as const;
    const sizes = choice('sizes', { s: undefined, m: undefined }, list);
    const first = text('first', { conditions: answerIs('sizes.0', 's') });
    expect(serve([sizes, first], {}).questions[1]).toEqual(text('first'));
  });

  test('rules out what a default does when the context says not to ask again', () => {
    const questions = [
      text('a', { default: 'x', reask: organizationIs('tier', 'pro') }),
      text('b', { conditions: answerIs('a', 'y') }),
    ];
    expect(keysOf(questions, { tier: 'free' })).toEqual(['a']);
    expect(keysOf(questions, { tier: 'pro' })).toEqual(['a', 'b']);
  });

  test('works out when to ask again from what was left out above', () => {
    const questions = [
      text('a', { conditions: isTier('internal') }),
      text('b', { default: 'x', reask: answerIs('a', 'x') }),
    ];
    expect(serve(questions, { tier: 'pro' }).questions).toEqual([text('b', { default: 'x' })]);
  });

  test('keeps a test of two answers while one is still to come, whatever is known of the other', () => {
    const conditions = answered('from', { operator: 'notEquals', path: 'to' });
    const shared = answered('tags', {
      arrayOperator: 'any',
      condition: { field: '$', operator: 'equals', path: '$$.to' },
    });
    const from: Record<string, ComposedQuestion> = {
      'left out': text('from', { conditions: isTier('internal') }),
      'a default': text('from', { default: 'x' }),
      'the only option': choice('from', { x: undefined, y: isTier('internal') }),
    };
    const tags = text('tags', { type: 'String[]', default: ['x'] });
    for (const question of Object.values(from)) {
      const why = text('why', { conditions, required: shared });
      expect(serve([question, tags, text('to'), why], {}).questions).toContainEqual(why);
      const known = [question, tags, text('to', { default: 'x' }), why];
      expect(keysOf(known).includes('why')).toBe(question === from['left out']);
    }
  });

  test('keeps them when one condition compares an answer on both sides', () => {
    const differs = (field: string, path: string) =>
      answered(field, { operator: 'notEquals', path });
    const conditions = { all: [differs('a', 'b'), differs('b', 'c')] };
    const questions = [text('a', { default: 'x' }), text('b', { default: 'y' }), text('c')];
    expect(keysOf([...questions, text('why', { conditions })])).toEqual(['a', 'b', 'c', 'why']);
    const isTierB = answered('b', { operator: 'equals', path: 'context:Organization.tier' });
    const known = { any: [isTierB, answered('a', { operator: 'equals', path: 'b' })] };
    expect(keysOf([...questions, text('why', { conditions: known })])).toEqual(['a', 'b', 'c']);
  });

  test('settles one of two answers whose keys start alike', () => {
    const conditions = answered('size.width', { operator: 'greaterThan', path: 'size.height' });
    const height = text('size.height', { type: 'Int', input: 'number', default: 10 });
    const width = text('size.width', { type: 'Int', input: 'number' });
    const [, , why] = serve([height, width, text('why', { conditions })], {}).questions;
    expect(why?.conditions).toEqual(answered('size.width', { operator: 'greaterThan', value: 10 }));
  });

  test('sends no rule about a part that the actor or the context does not have', () => {
    const conditions = {
      any: [
        answered('context:Organization.plan', { operator: 'notExists' }),
        organizationIs('plan.name', 'pro'),
        answered('name', { operator: 'exists' }),
      ],
    };
    const form = serve([text('name'), text('why', { conditions })], { plan: { seats: 5 } });
    expect(form.questions[1]?.conditions).toEqual(answered('name', { operator: 'exists' }));
  });

  const lapsed = answered('context:Organization.trialEndsOn', {
    dateOperator: 'before',
    value: '2026-01-01',
  });
  const noTrial = organizationIs('trialEndsOn', '');
  const ended = text('ended', { default: 'soon' });
  const hasEnded = answered('ended', { dateOperator: 'before', value: '2026-01-01' });
  const isLastDay = answered('ended', {
    dateOperator: 'on',
    path: 'context:Organization.trialEndsOn',
  });
  const isTheirName = answered('context:Organization.trialEndsOn', {
    operator: 'equals',
    path: 'name',
  });
  const guarded: Record<string, [ComposedQuestion, string[]]> = {
    'an untaken branch': [
      text('b', { conditions: { if: noTrial, then: true, else: lapsed } }),
      ['b'],
    ],
    'an untaken branch that reads an answer': [
      text('b', { conditions: { if: noTrial, then: true, else: hasEnded } }),
      ['b'],
    ],
    'an untaken branch that compares one with the context': [
      text('b', { conditions: { if: noTrial, then: true, else: isLastDay } }),
      ['b'],
    ],
    'an untaken branch that compares the context with one': [
      text('b', { conditions: { if: noTrial, then: true, else: isTheirName } }),
      ['b'],
    ],
    'an arm after a true one': [text('b', { conditions: { any: [noTrial, lapsed] } }), ['b']],
    'the options of a hidden question': [choice('b', { x: lapsed }, { conditions: false }), []],
    'when to ask one again': [text('b', { conditions: false, reask: lapsed }), []],
    'the requirement of one': [text('b', { conditions: false, required: lapsed }), []],
    'the requirement of one with no options left': [
      choice('b', { x: false }, { required: lapsed }),
      [],
    ],
  };
  for (const [name, [question, kept]] of Object.entries(guarded))
    test(`does not run a test the form guards: ${name}`, () => {
      expect(keysOf([ended, text('name'), question], { trialEndsOn: '' })).toEqual([
        'ended',
        'name',
        ...kept,
      ]);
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
    serve([{ ...department, ...rest }, team, why], organization).questions.filter(
      ({ key }) => key !== 'department',
    );

  test('is an answer already, so what it rules out never reaches the browser', () => {
    expect(teams({ default: 'sales' })).toEqual([choice('team', { audit: undefined })]);
  });

  test('is not while the question may be asked again, or may not apply', () => {
    const sometimes = { default: 'sales', reask: answerIs('other', 'x') };
    const other = text('other');
    expect(serve([department, team], {}).questions).toEqual([department, team]);
    expect(serve([other, { ...department, ...sometimes }, team], {}).questions).toContainEqual(
      team,
    );
    expect(teams({ default: 'sales', reask: true })).toEqual([team, why]);
    expect(teams({ default: 'sales', reask: isTier('pro') }, { tier: 'pro' })).toEqual([team, why]);
    expect(teams({ default: 'sales', reask: isTier('pro') }, { tier: 'free' })).toHaveLength(1);
  });

  test('is not when it is no option, or nothing at all', () => {
    expect(teams({ default: 'gone' })).toEqual([team, why]);
    const list = { type: 'String[]', input: 'multiSelect', default: [] } as const;
    expect(teams(list)).toEqual([team, why]);
  });
});

describe('the actor and the context', () => {
  const isAdmin = answerIs('actor:User.role', 'admin');
  const keysFor = (
    questions: ComposedQuestion[],
    given: Pick<ServeFormOptions, 'actor' | 'context'>,
  ) => serveForm({ questions, ...given }).questions.map(({ key }) => key);
  const actor = (role: string) => ({ model: 'User', record: { id: 'u1', role } });

  test('are read by map and model', () => {
    const questions = [
      text('salary', { conditions: isAdmin }),
      text('token', { conditions: answered('actor:Token.id', { operator: 'exists' }) }),
      text('permit', { conditions: answerIs('context:Account.region', 'CA') }),
    ];
    const context = { Account: { region: 'CA' } };
    expect(keysFor(questions, { actor: actor('admin'), context })).toEqual(['salary', 'permit']);
    expect(keysFor(questions, { actor: actor('member') })).toEqual([]);
    expect(keysFor(questions, { actor: { model: 'Token', record: { id: 't1' } } })).toEqual([
      'token',
    ]);
  });

  test('one question can ask something else in each region', () => {
    const region = (value: string) => answerIs('context:Account.region', value);
    const over = (value: number) => answered('employees', { operator: 'greaterThan', value });
    const employees = text('employees', { type: 'Int', input: 'number' });
    const conditions = {
      any: [{ all: [region('CA'), over(50)] }, { all: [region('NY'), over(100)] }],
    };
    const inRegion = (value: string) =>
      serveForm({
        questions: [employees, text('plan', { conditions })],
        context: { Account: { region: value } },
      }).questions;
    expect(inRegion('CA')).toEqual([employees, text('plan', { conditions: over(50) })]);
    expect(inRegion('NY')).toEqual([employees, text('plan', { conditions: over(100) })]);
    expect(inRegion('NV')).toEqual([employees]);
  });

  test('are missing as a whole when a part of them is read first', () => {
    const exists = (field: string) => answered(`context:Account.${field}`, { operator: 'exists' });
    const conditions = { any: [exists('size.width'), exists('size')] };
    expect(keysFor([text('a', { conditions })], { context: { Account: {} } })).toEqual([]);
  });

  test('are worked out when a field of theirs is missing', () => {
    const record = Object.freeze({ id: 'u1', team: Object.freeze({}) });
    const isLead = answerIs('actor:User.team.role', 'lead');
    const form = serveForm({
      questions: [text('a', { conditions: isLead }), text('b', { required: isLead })],
      actor: { model: 'User', record },
    });
    expect(form.questions).toEqual([text('b')]);
  });

  test('read as check() reads them when they are missing', () => {
    const conditions = answered('actor:User.role', { operator: 'notEquals', value: 'admin' });
    expect(keysFor([text('a', { conditions })], {})).toEqual(['a']);
    const signedIn = answered('actor:User.id', { operator: 'exists' });
    expect(keysFor([text('a', { conditions: { all: [signedIn, conditions] } })], {})).toEqual([]);
  });
});

describe('a bind', () => {
  const conditions = answered('state', { operator: 'in', bind: 'states' });
  const questions = [text('state'), text('why', { conditions })];

  test('gets its value before the form is sent', () => {
    const form = serveForm({ questions, bindings: { states: ['CA', 'NV'] } });
    expect(form.questions[1]?.conditions).toEqual(
      answered('state', { operator: 'in', value: ['CA', 'NV'] }),
    );
  });

  test('gets its value wherever a condition can be', () => {
    const inStates = answered('state', { operator: 'in', value: ['CA'] });
    const everywhere = (each: Condition) =>
      choice('b', { x: each, y: undefined }, { required: each, default: 'x', reask: each });
    const form = serveForm({
      questions: [text('state'), everywhere(conditions)],
      bindings: { states: ['CA'] },
    });
    expect(form.questions[1]).toEqual(everywhere(inStates));
  });

  test('is refused when nobody supplied it, in a part this person cannot have too', () => {
    expect(() => serveForm({ questions })).toThrow('Missing binding for "states"');
    const hidden = choice('b', { x: conditions }, { conditions: false });
    expect(() => serveForm({ questions: [text('state'), hidden] })).toThrow(
      'Missing binding for "states"',
    );
    const since = answered('state', { dateOperator: 'after', bind: 'since' });
    const inside = { since: { ago: { days: { bind: 'days' } } } } as never;
    expect(() =>
      serveForm({ questions: [text('state'), text('b', { required: since })], bindings: inside }),
    ).toThrow('Missing binding for "days"');
    const optional = answered('state', { operator: 'equals', bind: 'home', bindOptional: true });
    expect(
      serveForm({ questions: [text('state'), text('b', { required: optional })] }).questions,
    ).toHaveLength(2);
  });
});

describe('an option this person cannot have', () => {
  const isInternal = isTier('internal');
  const department = choice('department', {
    sales: undefined,
    people: undefined,
    legal: isInternal,
  });
  const isLegal = answerIs('department', 'legal');
  const matter = text('matter', { conditions: isLegal });

  test('takes what waits for it along', () => {
    const questions = [
      department,
      matter,
      text('urgent', { conditions: answered('matter', { operator: 'exists' }) }),
      text('notLegal', {
        conditions: answered('department', { operator: 'notEquals', value: 'legal' }),
      }),
    ];
    expect(keysOf(questions, { tier: 'internal' })).toEqual([
      'department',
      'matter',
      'urgent',
      'notLegal',
    ]);
    const form = serve(questions, { tier: 'pro' });
    expect(form.questions.map(({ key }) => key)).toEqual(['department', 'notLegal']);
    expect(JSON.stringify(form)).not.toContain('"legal"');
  });

  test('takes its part of a condition along', () => {
    const isSales = answerIs('department', 'sales');
    const conditions = { any: [isLegal, isSales] };
    const [, why] = serve([department, text('why', { conditions })], { tier: 'pro' }).questions;
    expect(why?.conditions).toEqual(answered('department', { operator: 'in', value: ['sales'] }));
  });

  test('is not named by a rule that lists it', () => {
    for (const operator of ['in', 'notIn']) {
      const conditions = answered('department', { operator, value: ['legal', 'sales'] });
      const [, why] = serve([department, text('why', { conditions })], { tier: 'pro' }).questions;
      expect(why?.conditions).toEqual(answered('department', { operator, value: ['sales'] }));
    }
  });

  test('is not in the answer to a question this person never sees', () => {
    const teams = choice(
      'teams',
      { a: undefined, b: undefined },
      { ...several, conditions: isInternal },
    );
    const team = choice('team', { a: undefined, b: undefined });
    const conditions = answered('team', { operator: 'notIn', path: 'teams' });
    const form = serve([teams, team, text('why', { conditions })], { tier: 'pro' });
    const { questions } = displayForm({ form, draft: { team: 'a' } });
    expect(questions.filter(({ status }) => status === 'shown').map(({ key }) => key)).toEqual([
      'team',
    ]);
  });

  test('is not taken for one of several whose name has it inside', () => {
    const options = { sales: isInternal, salesforce: undefined };
    const teams = choice('teams', options, several);
    const conditions = answered('teams', { operator: 'contains', value: 'sales' });
    const questions = [teams, text('why', { conditions })];
    expect(keysOf(questions, { tier: 'internal' })).toEqual(['teams', 'why']);
    expect(keysOf(questions, { tier: 'pro' })).toEqual(['teams']);
  });

  test('does not break a rule about the date it stands for', () => {
    const when = choice('when', { '2026-05-01': undefined, later: undefined });
    const conditions = answered('when', { dateOperator: 'before', value: '2026-06-01' });
    expect(keysOf([when, text('why', { conditions })])).toEqual(['when', 'why']);
  });

  test('takes its write-in along', () => {
    for (const rest of [{}, several]) {
      const source = choice(
        'source',
        { news: undefined, friend: undefined, other: isInternal },
        rest,
      );
      const writeInFor = { question: 'source', option: 'other' };
      const questions = [source, text('sourceOther', { writeInFor })];
      const context = { Organization: { tier: 'internal' } };
      expect(serveForm({ questions, context }).questions[1]).toMatchObject({ writeInFor });
      expect(keysOf(questions, { tier: 'pro' })).toEqual(['source']);
    }
  });

  test('may leave one, which is then the answer', () => {
    const size = choice('size', { s: undefined, xl: isInternal });
    const questions = [
      size,
      text('fit', { conditions: answerIs('size', 'xl') }),
      text('small', { conditions: answerIs('size', 's') }),
    ];
    expect(serve(questions, { tier: 'pro' }).questions).toEqual([
      choice('size', { s: undefined }),
      text('small'),
    ]);
  });

  test('takes a test along that compares it with the context', () => {
    const isOurs = answered('department', { operator: 'equals', path: 'context:Organization.own' });
    const questions = [department, text('why', { conditions: { all: [isOurs], error: 'no' } })];
    expect(keysOf(questions, { own: 'legal' })).toEqual(['department']);
    expect(keysOf(questions, { own: 'sales' })).toEqual(['department', 'why']);
  });

  test('says nothing of a test that compares with something else', () => {
    const conditions = answered('department', {
      operator: 'in',
      path: 'context:Organization.open',
    });
    const [, why] = serve([department, text('why', { conditions })], { open: ['sales'] }).questions;
    expect(why?.conditions).toEqual(answered('department', { operator: 'in', value: ['sales'] }));
  });

  test('may leave one that is only sometimes the answer', () => {
    const size = choice('size', { s: undefined }, { conditions: answerIs('other', 'x') });
    const small = text('small', { conditions: answerIs('size', 's') });
    const several = choice('sizes', { s: undefined }, { type: 'String[]', input: 'multiSelect' });
    const many = text('many', {
      conditions: answered('sizes', { operator: 'contains', value: 's' }),
    });
    const questions = [text('other'), size, small, several, many];
    expect(serve(questions, {}).questions).toEqual(questions);
  });

  test('says nothing of a condition that waits for another question too', () => {
    const size = choice('size', { s: undefined, m: undefined });
    const conditions = { all: [answerIs('department', 'sales'), answerIs('size', 'm')] };
    const questions = [department, size, text('why', { conditions })];
    expect(keysOf(questions, { tier: 'pro' })).toEqual(['department', 'size', 'why']);
  });

  test('says nothing of a list whose items have a field by the same name', () => {
    const size = { field: 'size', operator: 'equals', value: 'xl' };
    const conditions = answered('context:Organization.orders', {
      arrayOperator: 'any',
      condition: size,
    });
    const { questions } = serveForm({
      questions: [choice('size', { s: undefined, m: undefined }), text('why', { conditions })],
      context: { Organization: { orders: [{ size: 'xl' }] } },
    });
    expect(questions.map(({ key }) => key)).toEqual(['size', 'why']);
  });

  test('says nothing of a list compared as a whole', () => {
    const sizes = choice(
      'sizes',
      { s: undefined, m: undefined },
      { type: 'String[]', input: 'multiSelect' },
    );
    const both = text('both', { conditions: answerIs('sizes', ['s', 'm']) });
    const contains = (value: string) => answered('sizes', { operator: 'contains', value });
    const each = text('each', { conditions: { all: [contains('s'), contains('m')] } });
    const isNotFirst = { field: '$', operator: 'notEquals', path: '$$.sizes.0' };
    const two = text('two', {
      conditions: answered('sizes', { arrayOperator: 'any', condition: isNotFirst }),
    });
    expect(keysOf([sizes, both, each, two])).toEqual(['sizes', 'both', 'each', 'two']);
  });
});

describe('what reaches the browser', () => {
  const owner = { name: 'x', salary: 9 };
  test('is only the context value an answer is compared with', () => {
    const questions = [seats, text('why', { conditions: overCapacity })];
    const form = serve(questions, { capacity: 24, tier: 'pro' });
    expect(form).toEqual({
      questions: [
        seats,
        text('why', { conditions: answered('seats', { operator: 'greaterThan', value: 24 }) }),
      ],
    });
  });

  test('is nothing once the question that read it is left out', () => {
    const conditions = { all: [isTier('pro'), overCapacity] };
    const form = serve([seats, text('why', { conditions })], { capacity: 24, tier: 'free' });
    expect(form).toEqual({ questions: [seats] });
  });

  test('is the same value the server has', () => {
    const at = new Date('2026-01-01T10:00:00Z');
    const conditions = answered('when', { dateOperator: 'after', path: 'context:Organization.at' });
    const form = serve([text('when', { type: 'DateTime' }), text('why', { conditions })], { at });
    expect(form).toEqual(JSON.parse(JSON.stringify(form)));
  });

  const hasRestricted = answered('tags', {
    arrayOperator: 'any',
    condition: { field: '$', operator: 'in', path: '$$.context:Organization.restricted' },
  });
  const tags = text('tags', { type: 'String[]' });

  test('is a list, when each answer is compared with it', () => {
    const form = serve([tags, text('why', { conditions: hasRestricted })], { restricted: ['x'] });
    expect(form.questions[1]?.conditions).toEqual(
      answered('tags', {
        arrayOperator: 'any',
        condition: { field: '$', operator: 'in', value: ['x'] },
      }),
    );
  });

  const isPaidWell = {
    field: '$$.context:Organization.owner.salary',
    operator: 'greaterThan',
    value: 5,
  };
  const isX = { field: '$', operator: 'equals', value: 'x' };

  test('is not what a list test reads by itself', () => {
    const condition = { all: [isX, isPaidWell] };
    const required = answered('tags', { arrayOperator: 'any', filter: isPaidWell, condition });
    const [, why] = serve([tags, text('why', { required })], { owner }).questions;
    expect(why?.required).toEqual(
      answered('tags', { arrayOperator: 'any', filter: true, condition: isX }),
    );
  });

  const refused: Record<string, [Condition, string]> = {
    'a whole record': [
      answered('why', { operator: 'equals', path: 'context:Organization.owner' }),
      'compare with a field of it',
    ],
    'a whole record on the left': [
      answered('context:Organization.owner', { operator: 'equals', path: 'why' }),
      "write the test with 'why' as its field",
    ],
    'a list of the context': [
      answered('context:Organization.owners', {
        arrayOperator: 'any',
        condition: { field: 'name', operator: 'equals', path: 'why' },
      }),
      'is known and its rule reads what is not',
    ],
    'a total of the context': [
      answered('context:Organization.owners', {
        aggregate: { mode: 'sum', field: 'salary' },
        operator: 'greaterThan',
        path: 'why',
      }),
      'is known and its rule reads what is not',
    ],
  };
  for (const [name, [required, message]] of Object.entries(refused))
    test(`is never ${name}`, () => {
      const questions = [text('why'), tags, text('b', { required })];
      expect(() => serve(questions, { owner, owners: [owner] })).toThrow(message);
    });
});
