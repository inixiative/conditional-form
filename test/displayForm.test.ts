import { describe, expect, test } from 'bun:test';
import { type Condition, check } from '@inixiative/json-rules';
import {
  answersToRecord,
  buildForm,
  type ComposedQuestion,
  type DisplayedForm,
  type DisplayedQuestion,
  displayForm,
  type ValueType,
} from '../src';
import {
  answered,
  answerIs,
  checkbox,
  choice,
  formOf,
  organizationIs,
  several,
  text,
} from './fixtures';

const ofType = (key: string, type: ValueType) => text(key, { type });

const display = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  context: Record<string, unknown> = {},
) => displayForm({ form: buildForm({ form: formOf(questions), context }), draft });

const questionIn = (form: DisplayedForm, key: string): DisplayedQuestion => {
  const question = form.questions.find((each) => each.key === key);
  if (!question) throw new Error(`no question ${key}`);
  return question;
};

describe('displayForm', () => {
  test('keeps a hidden answer in the draft and out of what is sent', () => {
    const questions = [text('why', { showWhen: answerIs('leaving', true) }), checkbox('leaving')];
    const draft = Object.freeze({ leaving: false, why: 'moving' });
    expect(display(questions, draft).answers).toEqual({ leaving: false });
    expect(display(questions, { ...draft, leaving: true }).answers).toEqual({
      leaving: true,
      why: 'moving',
    });
  });

  const delivery = choice('delivery', {
    post: answered('country', { operator: 'in', value: ['US', 'FR'] }),
    express: answerIs('country', 'US'),
    pickup: answerIs('country', 'US'),
  });
  const shipping = [
    delivery,
    text('country'),
    text('note', { showWhen: answerIs('delivery', 'post') }),
  ];

  test('offers the options that apply', () => {
    const form = display(shipping, { country: 'US', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'shown', value: 'express' });
    expect(form.answers).toEqual({ country: 'US', delivery: 'express' });
  });

  test('hides a single option, sends it, and lets later conditions read it', () => {
    const form = display(shipping, { country: 'FR', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'automatic', value: 'post' });
    expect(form.answers).toEqual({ country: 'FR', delivery: 'post' });
    expect(questionIn(form, 'note').status).toBe('shown');
  });

  test('sends nothing when no option is left, even if required', () => {
    const form = display([{ ...delivery, requiredWhen: true }, text('country')], { country: 'JP' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'hidden', value: undefined });
    expect(form).toMatchObject({ answers: { country: 'JP' }, valid: true });
  });

  test('treats a pick that is no longer offered as unanswered', () => {
    const questions = [
      choice(
        'size',
        { s: undefined, m: undefined, l: answerIs('tall', true) },
        { requiredWhen: true },
      ),
      checkbox('tall'),
    ];
    const form = display(questions, { size: 'l', tall: false });
    expect(form.answers).toEqual({ tall: false });
    expect(form.issues).toEqual([{ key: 'size', code: 'required' }]);
  });

  test('keeps showing a choose-several question with one option left', () => {
    const extras = choice('extras', { gift: undefined }, several);
    expect(questionIn(display([extras], {}), 'extras')).toMatchObject({
      status: 'shown',
      value: [],
    });
    expect(display([extras], { extras: ['gift', 'gone'] }).answers).toEqual({ extras: ['gift'] });
  });

  test('reads a checkbox as true or false, and needs a tick when required', () => {
    const agree = checkbox('agree', { requiredWhen: true });
    expect(display([agree], {})).toMatchObject({ answers: { agree: false }, valid: false });
    expect(display([agree], { agree: true }).valid).toBe(true);
  });

  test('requires from the finished answers, both ways round', () => {
    const exists = { operator: 'exists' };
    const questions = [
      text('email', { requiredWhen: answered('phone', exists) }),
      text('phone', { requiredWhen: answered('email', exists) }),
    ];
    expect(display(questions, {}).valid).toBe(true);
    expect(display(questions, { email: 'a@b.c' }).issues).toEqual([
      { key: 'phone', code: 'required' },
    ]);
  });

  test('reads the context, which a draft cannot replace', () => {
    const showWhen = { field: 'actor:User.role', operator: 'equals', value: 'admin' } as Condition;
    const questions = [text('audit', { showWhen })];
    const draft = { audit: 'x', 'actor:User': { role: 'admin' } };
    expect(display(questions, draft, { 'actor:User': { role: 'guest' } }).answers).toEqual({});
    expect(display(questions, draft, { 'actor:User': { role: 'admin' } }).answers).toEqual({
      audit: 'x',
    });
  });

  const wrong: [ValueType, unknown][] = [
    ['Int', '12'],
    ['Int', 1.5],
    ['Decimal', Number.NaN],
    ['String', 5],
    ['Boolean', 'yes'],
    ['DateTime', '2027-03-05T18:00'],
    ['DateTime', '2027-02-30T18:00Z'],
    ['String[]', 'a'],
    ['Int[]', [1, '2']],
    ['Json', () => 1],
  ];
  for (const [type, entered] of wrong)
    test(`refuses ${String(entered)} as a ${type}`, () => {
      expect(display([ofType('a', type)], { a: entered }).issues).toEqual([
        { key: 'a', code: 'invalidType' },
      ]);
    });

  const right: [ValueType, unknown][] = [
    ['Int', 12],
    ['Decimal', 12.5],
    ['DateTime', '2027-03-05T18:00:00.000-05:00'],
    ['String[]', ['a', 'b']],
    ['Json', { lines: ['1 Main St'], floor: null }],
    ['IntRange', [8, 8]],
    ['DateRange', ['2027-03-01', '2027-03-05']],
  ];
  for (const [type, entered] of right)
    test(`takes ${JSON.stringify(entered)} as a ${type}`, () => {
      expect(display([ofType('a', type)], { a: entered })).toMatchObject({
        valid: true,
        answers: { a: entered },
      });
    });

  const ranges: Record<string, [unknown, object[]]> = {
    'half filled in': [[8, null], [{ key: 'a', code: 'invalidRange' }]],
    'the wrong way round': [[9, 3], [{ key: 'a', code: 'invalidRange' }]],
    'cleared at both ends': [[null, null], []],
  };
  for (const [name, [entered, issues]] of Object.entries(ranges))
    test(`does not send a range ${name}`, () => {
      const form = display([ofType('a', 'IntRange')], { a: entered });
      expect([form.answers, form.issues]).toEqual([{}, issues] as never);
    });

  test('reads an earlier range, both ends included', () => {
    const inRange = answered('seats', { operator: 'between', path: 'players' });
    const questions = [
      ofType('players', 'IntRange'),
      ofType('seats', 'Int'),
      text('note', { showWhen: inRange }),
    ];
    const noteShows = (seats: number | null, players: unknown = [8, 32]) =>
      questionIn(display(questions, { players, seats }), 'note').status === 'shown';
    expect([7, 8, 32, 33].map((seats) => noteShows(seats))).toEqual([false, true, true, false]);
    expect([noteShows(null), noteShows(9, null)]).toEqual([false, false]);
  });

  test('takes ids as keys, and stops counting a pick once its question hides', () => {
    const [role, tools] = ['0113064c-ad6f-4465-b545', '45873296-8f7f-40d5-bbf0'];
    const questions = [
      choice(role, { admin: undefined, buyer: undefined }),
      choice(
        tools,
        { crm: undefined, bi: undefined },
        { ...several, showWhen: answerIs(role, 'admin') },
      ),
      text('why', {
        showWhen: {
          if: answered(tools, { operator: 'contains', value: 'bi' }),
          then: false,
          else: true,
        },
      }),
    ];
    const draft = { [tools]: ['bi'], why: 'x' };
    expect(display(questions, { ...draft, [role]: 'admin' }).answers).toEqual({
      [role]: 'admin',
      [tools]: ['bi'],
    });
    expect(display(questions, { ...draft, [role]: 'buyer' }).answers).toEqual({
      [role]: 'buyer',
      why: 'x',
    });
  });

  test('picks an option by its id, and by its value when it has none', () => {
    const plan = text('plan', {
      input: 'select',
      options: [
        { id: 'opt-1', value: 5, label: 'Five', showWhen: true },
        { value: 'none', label: 'None', showWhen: true },
      ],
    });
    const questions = [plan, text('why', { showWhen: answerIs('plan', 'opt-1') })];
    const pick = (value: unknown) => display(questions, { plan: value, why: 'x' }).answers;
    expect(pick('opt-1')).toEqual({ plan: 'opt-1', why: 'x' });
    expect(pick('none')).toEqual({ plan: 'none' });
    expect(pick(5)).toEqual({});
  });

  const breaking: Record<string, [Condition, unknown]> = {
    'text read as a date': [
      answered('meta.when', { dateOperator: 'before', value: '2026-01-01' }),
      { when: 'soon' },
    ],
    'one value read as a list': [
      answered('meta', { arrayOperator: 'any', condition: { field: '$', operator: 'exists' } }),
      5,
    ],
    'one value read as a range': [answered('seats', { operator: 'between', path: 'meta' }), 'x'],
  };
  for (const [name, [showWhen, meta]] of Object.entries(breaking))
    test(`a draft can't stop the form with ${name}`, () => {
      const questions = [ofType('meta', 'Json'), ofType('seats', 'Int'), text('b', { showWhen })];
      expect(display(questions, { meta, seats: 3, b: 'x' }).answers).toEqual({
        meta,
        seats: 3,
      } as never);
    });

  test('fails only the test that an answer breaks, as the built form does', () => {
    const early = answered('meta.when', { dateOperator: 'before', value: '2026-01-01' });
    const given = answered('meta', { operator: 'exists' });
    const isPro = organizationIs('tier', 'pro');
    const questions = [
      ofType('meta', 'Json'),
      text('a', { requiredWhen: { any: [early, given] } }),
      text('b', { showWhen: { any: [early, isPro] } }),
    ];
    const context = { 'tenant:Organization': { tier: 'pro' } };
    const form = display(questions, { meta: { when: 'soon' }, b: 'x' }, context);
    expect(form.issues).toEqual([{ key: 'a', code: 'required' }]);
    expect(form.answers).toMatchObject({ b: 'x' });
  });

  test('takes a draft that is nothing, or nested too deep to read', () => {
    const questions = [{ ...ofType('a', 'Json'), requiredWhen: true }];
    const form = buildForm({ form: formOf(questions), context: {} });
    for (const draft of [null, undefined])
      expect(displayForm({ form, draft }).issues).toEqual([{ key: 'a', code: 'required' }]);
    const deep = JSON.parse('['.repeat(50_000) + ']'.repeat(50_000));
    expect(displayForm({ form, draft: { a: deep } }).issues).toEqual([
      { key: 'a', code: 'invalidType' },
    ]);
  });

  test('sends no blanks', () => {
    const questions = [text('a'), ofType('b', 'String[]'), ofType('c', 'String[]')];
    expect(display(questions, { a: '  ', b: ['x', '', ' '], c: [''] }).answers).toEqual({
      b: ['x'],
    });
  });

  test('puts the ends of a range in order of time', () => {
    const [late, early] = ['2027-03-01T10:00:00+05:00', '2027-03-01T09:00:00Z'];
    const issuesOf = (a: unknown) => display([ofType('a', 'DateTimeRange')], { a }).issues.length;
    expect([issuesOf([late, early]), issuesOf([early, late])]).toEqual([0, 1]);
  });

  test('shows no conditions', () => {
    const questions = [
      choice('a', { x: answerIs('b', 'y') }, { showWhen: answerIs('b', 'y') }),
      text('b'),
    ];
    expect(JSON.stringify(display(questions, { b: 'y' }))).not.toContain('showWhen');
  });

  test('reads the clock it is given, and the current time without one', () => {
    const showWhen = answered('day', { dateOperator: 'before', value: { ago: { days: 3 } } });
    const questions = [ofType('day', 'Date'), text('b', { showWhen })];
    const form = buildForm({ form: formOf(questions), context: {} });
    const draft = { day: '2020-01-01', b: 'x' };
    const checkOptions = { now: new Date('2020-01-02T00:00:00Z') };
    expect(displayForm({ form, draft }).answers).toEqual(draft);
    expect(displayForm({ form, draft, checkOptions }).answers).toEqual({ day: '2020-01-01' });
  });

  test('false and an empty list are answers to a Json question', () => {
    const questions = [{ ...ofType('a', 'Json'), requiredWhen: true }];
    expect(display(questions, { a: false })).toMatchObject({ valid: true, answers: { a: false } });
    expect(display(questions, { a: [] })).toMatchObject({ valid: true, answers: { a: [] } });
  });

  test('puts an answer where its key says, for conditions and for the record', () => {
    const questions = [
      text('note', { showWhen: answerIs('configuration.rounds', 5) }),
      ofType('configuration.rounds', 'Int'),
    ];
    const { answers } = display(questions, { 'configuration.rounds': 5, note: 'x' });
    expect(answersToRecord(answers)).toEqual({ configuration: { rounds: 5 }, note: 'x' });
  });

  for (const date of ['2024-02-31', '2023-02-29', '2024-13-01', '2024-1-1', 'soon'])
    test(`refuses ${date} as a date, with a condition on it`, () => {
      const early = answered('on', { dateOperator: 'before', value: '2026-01-01' });
      const questions: ComposedQuestion[] = [
        ofType('on', 'Date'),
        text('why', { showWhen: early }),
      ];
      const form = display(questions, { on: date, why: 'x' });
      expect(form.answers).toEqual({});
      expect(form.issues).toEqual([{ key: 'on', code: 'invalidType' }]);
      expect(display(questions, { on: '2024-02-29', why: 'x' }).answers).toEqual({
        on: '2024-02-29',
        why: 'x',
      });
    });
});

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** The rules written out again, plainly, for questions that only read earlier ones. */
const expected = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  context: Record<string, unknown>,
) => {
  const answers: Record<string, unknown> = {};
  const holds = (condition?: Condition) =>
    condition === undefined || check(condition, { ...context, ...answers }) === true;
  const shown: ComposedQuestion[] = [];
  for (const question of questions) {
    const { key, type } = question;
    if (!holds(question.showWhen)) continue;
    const entered = draft[key];
    let value: unknown = type === 'Boolean' ? entered === true : (entered ?? undefined);
    if (question.options) {
      const offered = question.options.filter((o) => holds(o.showWhen)).map((o) => o.id);
      if (offered.length === 0) continue;
      if (type === 'String[]') value = offered.filter((id) => (entered as unknown[]).includes(id));
      else if (offered.length === 1) value = offered[0];
      else if (!offered.includes(value as string)) value = undefined;
      if (type === 'String[]' || offered.length > 1) shown.push(question);
    } else shown.push(question);
    if (value !== undefined && !(Array.isArray(value) && value.length === 0)) answers[key] = value;
  }
  const missing = shown
    .filter(({ requiredWhen }) => requiredWhen !== undefined && holds(requiredWhen))
    .map(({ key }) => key)
    .filter((key) => !answers[key]);
  return { answers, missing };
};

describe('random forms', () => {
  test('match the rules written out plainly, and the server agrees from the answers alone', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const random = seeded(seed);
      const pick = <T>(values: readonly T[]): T =>
        values[Math.floor(random() * values.length)] as T;
      const context = { 'tenant:Organization': { tier: pick(['free', 'pro']) } };
      const questions: ComposedQuestion[] = [];
      for (let index = 0; index < 8; index++) {
        const test = (): Condition =>
          index === 0 || random() < 0.4
            ? organizationIs('tier', pick(['free', 'pro']))
            : answered(`q${Math.floor(random() * index)}`, {
                operator: pick(['equals', 'notEquals', 'contains']),
                value: pick(['a', 'b']),
              });
        const nested = (depth: number): Condition => {
          if (depth === 0 || random() < 0.4) return test();
          const arm = () => nested(depth - 1);
          return pick<() => Condition>([
            () => ({ all: [arm(), arm()] }),
            () => ({ any: [arm(), arm()] }),
            () => ({ [pick(['all', 'any'])]: [] }) as unknown as Condition,
            () => ({ if: arm(), then: arm() }),
            () => ({ if: arm(), then: arm(), else: arm() }),
          ])();
        };
        const condition = () => (random() < 0.4 ? undefined : nested(2));
        const showWhen = condition();
        const requiredWhen = condition();
        const rest = {
          ...(showWhen !== undefined && { showWhen }),
          ...(requiredWhen !== undefined && { requiredWhen }),
        };
        const id = `q${index}`;
        const options = { a: condition(), b: condition(), c: condition() };
        questions.push(
          pick([
            text(id, rest),
            checkbox(id, rest),
            choice(id, options, rest),
            choice(id, options, { ...rest, ...several }),
          ]),
        );
      }
      const draft: Record<string, unknown> = {};
      for (const { key, type } of questions)
        draft[key] =
          type === 'String[]'
            ? ['a', 'b', 'c'].filter(() => random() < 0.5)
            : pick<unknown>(type === 'Boolean' ? [true, false, null] : ['a', 'b', 'c', null]);

      const { answers, missing } = expected(questions, draft, context);
      const form = buildForm({ form: formOf(questions.toReversed()), context });
      expect(JSON.stringify(form)).not.toContain('Organization');

      const page = displayForm({ form, draft });
      expect(page.answers).toEqual(answers as never);
      expect(page.issues.map(({ key }) => key).toSorted()).toEqual(missing.toSorted());
      expect(displayForm({ form, draft: page.answers })).toEqual(page);
    }
  });
});
