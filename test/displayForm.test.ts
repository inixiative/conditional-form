import { describe, expect, test } from 'bun:test';
import { type Condition, check } from '@inixiative/json-rules';
import { isNull, omitBy } from 'es-toolkit';
import {
  type AnswerValue,
  answersToRecord,
  type BuildFormOptions,
  buildForm,
  type ComposedQuestion,
  composeFreeForm,
  type DisplayedForm,
  type DisplayedQuestion,
  displayForm,
  type ValueType,
} from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, several, text } from './fixtures';

const ofType = (key: string, type: ValueType) => text(key, { type });
const range = (key: string, type: ValueType = 'Int[]') => text(key, { type, input: 'range' });

const display = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  given: Partial<BuildFormOptions> = {},
) => displayForm({ form: buildForm({ questions, ...given }), draft });

const questionIn = (form: DisplayedForm, key: string): DisplayedQuestion => {
  const question = form.questions.find((each) => each.key === key);
  if (!question) throw new Error(`no question ${key}`);
  return question;
};

describe('displayForm', () => {
  test('keeps a hidden answer in the draft and out of what is sent', () => {
    const questions = [text('why', { conditions: answerIs('leaving', true) }), checkbox('leaving')];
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
    text('note', { conditions: answerIs('delivery', 'post') }),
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
    const form = display([{ ...delivery, required: true }, text('country')], { country: 'JP' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'hidden', value: undefined });
    expect(form).toMatchObject({ answers: { country: 'JP' }, valid: true });
  });

  test('treats a pick that is no longer offered as unanswered', () => {
    const questions = [
      choice('size', { s: undefined, m: undefined, l: answerIs('tall', true) }, { required: true }),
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
    const agree = checkbox('agree', { required: true });
    expect(display([agree], {})).toMatchObject({ answers: { agree: false }, valid: false });
    expect(display([agree], { agree: true }).valid).toBe(true);
  });

  test('requires from the finished answers, both ways round', () => {
    const exists = { operator: 'exists' };
    const questions = [
      text('email', { required: answered('phone', exists) }),
      text('phone', { required: answered('email', exists) }),
    ];
    expect(display(questions, {}).valid).toBe(true);
    expect(display(questions, { email: 'a@b.c' }).issues).toEqual([
      { key: 'phone', code: 'required' },
    ]);
  });

  test('reads the actor, which a draft cannot replace', () => {
    const conditions = {
      field: 'actor:User.role',
      operator: 'equals',
      value: 'admin',
    } as Condition;
    const questions = [text('audit', { conditions })];
    const draft = { audit: 'x', 'actor:User': { role: 'admin' } };
    const answersAs = (role: string) =>
      display(questions, draft, { actor: { model: 'User', record: { role } } }).answers;
    expect(answersAs('guest')).toEqual({});
    expect(answersAs('admin')).toEqual({ audit: 'x' });
  });

  const wrong: [ValueType, unknown][] = [
    ['Int', '12'],
    ['Int', 1.5],
    ['Float', Number.NaN],
    ['String', 5],
    ['Boolean', 'yes'],
    ['DateTime', '2027-03-05T18:00'],
    ['DateTime', '2027-02-30T18:00Z'],
    ['String[]', 'a'],
    ['Int[]', [1, '2']],
  ];
  for (const [type, entered] of wrong)
    test(`refuses ${String(entered)} as a ${type}`, () => {
      expect(display([ofType('a', type)], { a: entered }).issues).toEqual([
        { key: 'a', code: 'invalidType' },
      ]);
    });

  const right: [ValueType, unknown][] = [
    ['Int', 12],
    ['Float', 12.5],
    ['DateTime', '2027-03-05T18:00:00.000-05:00'],
    ['String[]', ['a', 'b']],
    ['DateTime', '2027-03-01'],
    ['Boolean[]', [true, false]],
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
    'with three ends': [[1, 2, 9], [{ key: 'a', code: 'invalidRange' }]],
    'the wrong way round': [[9, 3], [{ key: 'a', code: 'invalidRange' }]],
    'cleared at both ends': [[null, null], []],
  };
  for (const [name, [entered, issues]] of Object.entries(ranges))
    test(`does not send a range ${name}`, () => {
      const form = display([range('a')], { a: entered });
      expect([form.answers, form.issues]).toEqual([{}, issues] as never);
    });

  test('takes a range of numbers or dates', () => {
    const questions = [range('a'), range('b', 'DateTime[]')];
    const draft = { a: [8, 8], b: ['2027-03-01', '2027-03-05'] };
    expect(display(questions, draft)).toMatchObject({ valid: true, answers: draft });
  });

  test('reads an earlier range, both ends included', () => {
    const inRange = answered('seats', { operator: 'between', path: 'players' });
    const questions = [
      range('players'),
      ofType('seats', 'Int'),
      text('note', { conditions: inRange }),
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
        { ...several, conditions: answerIs(role, 'admin') },
      ),
      text('why', {
        conditions: {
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
        { id: 'opt-1', value: 5, label: 'Five', conditions: true },
        { value: 'none', label: 'None', conditions: true },
      ],
    });
    const questions = [plan, text('why', { conditions: answerIs('plan', 'opt-1') })];
    const pick = (value: unknown) => display(questions, { plan: value, why: 'x' }).answers;
    expect(pick('opt-1')).toEqual({ plan: 'opt-1', why: 'x' });
    expect(pick('none')).toEqual({ plan: 'none' });
    expect(pick(5)).toEqual({});
  });

  const breaking: Record<string, [Condition, unknown]> = {
    'text read as a date': [
      answered('meta', { dateOperator: 'before', value: '2026-01-01' }),
      'soon',
    ],
    'one value read as a list': [
      answered('meta', { arrayOperator: 'any', condition: { field: '$', operator: 'exists' } }),
      'x',
    ],
    'one value read as a range': [answered('seats', { operator: 'between', path: 'meta' }), 'x'],
  };
  for (const [name, [conditions, meta]] of Object.entries(breaking))
    test(`a draft can't stop the form with ${name}`, () => {
      const questions = [text('meta'), ofType('seats', 'Int'), text('b', { conditions })];
      expect(display(questions, { meta, seats: 3, b: 'x' }).answers).toEqual({
        meta,
        seats: 3,
      } as never);
    });

  test('fails only the test that an answer breaks, as the built form does', () => {
    const early = answered('meta', { dateOperator: 'before', value: '2026-01-01' });
    const given = answered('meta', { operator: 'exists' });
    const isPro = organizationIs('tier', 'pro');
    const questions = [
      text('meta'),
      text('a', { required: { any: [early, given] } }),
      text('b', { conditions: { any: [early, isPro] } }),
    ];
    const context = { Organization: { tier: 'pro' } };
    const form = display(questions, { meta: 'soon', b: 'x' }, { context });
    expect(form.issues).toEqual([{ key: 'a', code: 'required' }]);
    expect(form.answers).toMatchObject({ b: 'x' });
  });

  test('takes a draft that is nothing, or nested too deep to read', () => {
    const questions = [text('a', { required: true })];
    const form = buildForm({ questions });
    for (const draft of [null, undefined])
      expect(displayForm({ form, draft }).issues).toEqual([{ key: 'a', code: 'required' }]);
    const deep = JSON.parse('['.repeat(50_000) + ']'.repeat(50_000));
    expect(displayForm({ form, draft: { a: deep } }).issues).toEqual([
      { key: 'a', code: 'invalidType' },
    ]);
  });

  describe('a default', () => {
    const size = choice('size', { s: undefined, l: answerIs('tall', true) }, { required: true });
    const asked = { default: 'l', reask: answerIs('unsure', true) };
    const questions = [{ ...size, ...asked }, checkbox('tall'), checkbox('unsure')];

    test('is sent without being shown, whatever the page sends', () => {
      const form = display([text('source', { default: 'web' })], { source: 'forged' });
      expect(questionIn(form, 'source')).toMatchObject({ status: 'automatic', value: 'web' });
      expect(form.answers).toEqual({ source: 'web' });
      expect(display([checkbox('a', { default: false, required: true })], {})).toMatchObject({
        valid: true,
        answers: { a: false },
      });
    });

    test('is filled in when the question is asked again, and can be changed', () => {
      const draft = { tall: true, unsure: true };
      const size = (form: DisplayedForm) => questionIn(form, 'size');
      expect(size(display(questions, draft))).toMatchObject({ status: 'shown', value: 'l' });
      const changed = display(questions, { ...draft, size: 's' });
      expect(size(changed)).toMatchObject({ status: 'shown', value: 's' });
      const sure = display(questions, { ...draft, unsure: false, size: 's' });
      expect(size(sure)).toMatchObject({ status: 'automatic', value: 's' });
      const cleared = display(questions, { ...draft, unsure: false, size: null });
      expect(size(cleared)).toMatchObject({ status: 'shown', issue: 'required' });
      const broken = [text('a', { type: 'Int', default: 1, reask: answerIs('b', 'x') }), text('b')];
      expect(questionIn(display(broken, { a: 'junk' }), 'a')).toMatchObject({
        status: 'shown',
        issue: 'invalidType',
      });
    });

    test('does not hide a checkbox that was sent something else', () => {
      const questions = [checkbox('a', { default: true, reask: answerIs('b', 'x') }), text('b')];
      expect(questionIn(display(questions, { a: 'junk' }), 'a')).toMatchObject({
        status: 'shown',
        issue: 'invalidType',
      });
    });

    test('is asked again for an answer that comes later', () => {
      const questions = [text('a', { default: 'x', reask: answerIs('b', 'no') }), text('b')];
      expect(questionIn(display(questions, { b: 'yes' }), 'a').status).toBe('automatic');
      expect(questionIn(display(questions, { b: 'no' }), 'a').status).toBe('shown');
    });

    test('stays cleared on the server', () => {
      const again = [text('a', { default: 'x', reask: true })];
      const page = display(again, { a: '' });
      expect(page.answers).toEqual({ a: null });
      expect(display(again, page.answers)).toEqual(page);
      const exists = answered('a', { operator: 'exists' });
      expect(
        questionIn(display([...again, text('b', { conditions: exists })], { a: null }), 'b').status,
      ).toBe('hidden');
    });

    test('that is not offered is not used', () => {
      const three = {
        ...size,
        options: [...(choice('_', { m: undefined }).options ?? []), ...(size.options ?? [])],
      };
      const form = display([{ ...three, default: 'l' }, checkbox('tall')], { tall: false });
      expect(questionIn(form, 'size')).toMatchObject({ status: 'shown', issue: 'required' });
      expect(display([{ ...three, default: 'l' }, checkbox('tall')], { tall: true })).toMatchObject(
        {
          answers: { size: 'l', tall: true },
        },
      );
    });
  });

  describe('a write-in', () => {
    const source = {
      key: 'source',
      type: 'String',
      input: 'select',
      label: 'Source',
      options: [
        'friend',
        { value: 'event', label: 'Event', writeIn: true },
        { value: 'other', label: 'Other', writeIn: true },
      ],
    } as const;
    const questions = composeFreeForm([source]);
    const written = { sourceWriteIn: 'The spring fair' };

    test('is asked for while its option is picked, and comes back with it', () => {
      const answersTo = (pick: string) => display(questions, { source: pick, ...written }).answers;
      expect(answersTo('event')).toEqual({ source: 'event', ...written });
      expect(answersTo('friend')).toEqual({ source: 'friend' });
      expect(answersTo('other')).toEqual({ source: 'other', ...written });
    });

    test('is required once picked, by the server and the page', () => {
      expect(display(questions, { source: 'other' }).issues).toEqual([
        { key: 'sourceWriteIn', code: 'required' },
      ]);
      expect(display(questions, {}).valid).toBe(true);
    });

    test('is asked for when the pick is one of several, or a default', () => {
      const several = { ...source, type: 'String[]', input: 'checkboxes' } as const;
      const many = composeFreeForm([{ ...several, options: source.options.slice(1, 2) }]);
      expect(display(many, { source: ['event'], ...written }).answers).toEqual({
        source: ['event'],
        ...written,
      });
      const filled = composeFreeForm([{ ...source, default: 'other' }]);
      expect(questionIn(display(filled, {}), 'sourceWriteIn')).toMatchObject({
        status: 'shown',
        required: true,
      });
    });
  });

  test('sends no blanks', () => {
    const questions = [text('a'), ofType('b', 'String[]'), ofType('c', 'String[]')];
    expect(display(questions, { a: '  ', b: ['x', '', ' '], c: [''] }).answers).toEqual({
      b: ['x'],
    });
  });

  test('puts the ends of a range in order of time', () => {
    const [late, early] = ['2027-03-01T10:00:00+05:00', '2027-03-01T09:00:00Z'];
    const issuesOf = (a: unknown) => display([range('a', 'DateTime[]')], { a }).issues.length;
    expect([issuesOf([late, early]), issuesOf([early, late])]).toEqual([0, 1]);
  });

  test('shows no conditions', () => {
    const questions = [
      choice('a', { x: answerIs('b', 'y') }, { conditions: answerIs('b', 'y'), default: 'x' }),
      text('b'),
    ];
    expect(JSON.stringify(display(questions, { b: 'y' }))).not.toMatch(/conditions|reask|default/);
  });

  test('reads the clock it is given, and the current time without one', () => {
    const conditions = answered('day', { dateOperator: 'before', value: { ago: { days: 3 } } });
    const questions = [ofType('day', 'DateTime'), text('b', { conditions })];
    const form = buildForm({ questions });
    const draft = { day: '2020-01-01', b: 'x' };
    const now = new Date('2020-01-02T00:00:00Z');
    expect(displayForm({ form, draft }).answers).toEqual(draft);
    expect(displayForm({ form, draft, now }).answers).toEqual({ day: '2020-01-01' });
  });

  test('reads the picks of a list one by one', () => {
    const isB = { field: '$', operator: 'equals', value: 'b' };
    const conditions = answered('picks', { arrayOperator: 'any', condition: isB });
    const picks = choice('picks', { a: undefined, b: undefined }, several);
    const questions = [picks, text('why', { conditions })];
    expect(questionIn(display(questions, { picks: ['a', 'b'] }), 'why').status).toBe('shown');
    expect(questionIn(display(questions, { picks: ['a'] }), 'why').status).toBe('hidden');
  });

  test('puts an answer where its key says, for conditions and for the record', () => {
    const questions = [
      text('note', { conditions: answerIs('configuration.rounds', 5) }),
      ofType('configuration.rounds', 'Int'),
    ];
    const { answers } = display(questions, { 'configuration.rounds': 5, note: 'x' });
    expect(answersToRecord(answers)).toEqual({ configuration: { rounds: 5 }, note: 'x' });
  });

  for (const date of ['2024-02-31', '2023-02-29', '2024-13-01', '2024-1-1', 'soon'])
    test(`refuses ${date} as a date, with a condition on it`, () => {
      const early = answered('on', { dateOperator: 'before', value: '2026-01-01' });
      const questions: ComposedQuestion[] = [
        ofType('on', 'DateTime'),
        text('why', { conditions: early }),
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

/** The rules written out again, plainly, for questions whose conditions only read earlier ones. */
const expected = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  given: Record<string, unknown>,
  bindings: BuildFormOptions['bindings'],
  locked: string[],
) => {
  const answers: Record<string, unknown> = {};
  const holds = (condition: Condition) =>
    check(condition, { ...given, ...omitBy(answers, isNull) }, { bindings }) === true;
  const asked: { question: ComposedQuestion; usesDefault: boolean }[] = [];
  for (const question of questions) {
    const { key, type } = question;
    if (!holds(question.conditions)) continue;
    const offered = question.options?.filter((o) => holds(o.conditions)).map((o) => o.id);
    if (offered?.length === 0) continue;
    const hasDefault = question.default !== undefined;
    const isOffered = [question.default].flat().every((id) => offered?.includes(id as string) ?? 1);
    const usesDefault = hasDefault && isOffered;
    const isEntered = key in draft && !(usesDefault && locked.includes(key));
    const entered = isEntered ? draft[key] : usesDefault ? question.default : undefined;
    let value: unknown = type === 'Boolean' ? entered === true : (entered ?? undefined);
    if (offered && type === 'String[]')
      value = offered.filter((id) => ((entered ?? []) as unknown[]).includes(id));
    else if (offered?.length === 1) value = offered[0];
    else if (offered && !offered.includes(value as string)) value = undefined;
    if (type === 'String[]' || offered?.length !== 1) asked.push({ question, usesDefault });
    if (value !== undefined && !(Array.isArray(value) && value.length === 0)) answers[key] = value;
    else if (hasDefault) answers[key] = null;
  }
  const shown = asked
    .map(({ question, usesDefault }) => ({ ...question, usesDefault }))
    .filter(({ key, reask, usesDefault }) => {
      const isAnswered = answers[key] !== undefined && answers[key] !== null;
      return !(usesDefault && isAnswered) || holds(reask);
    });
  const missing = shown.filter((each) => holds(each.required) && !answers[each.key]);
  const wronglyLocked = shown.filter((each) => each.usesDefault && locked.includes(each.key));
  return {
    answers,
    shown: shown.map(({ key }) => key),
    missing: missing.map(({ key }) => key),
    wronglyLocked: wronglyLocked.map(({ key }) => key),
  };
};

describe('random forms', () => {
  test('match the rules written out plainly, and the server agrees from the answers alone', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const random = seeded(seed);
      const pick = <T>(values: readonly T[]): T =>
        values[Math.floor(random() * values.length)] as T;
      const organization = { tier: pick(['free', 'pro']), plan: pick(['a', 'b', 'z', null]) };
      const user = { role: pick(['a', 'b']), picks: pick([[], ['a'], ['b', 'c']]) };
      const bindings = { mine: pick(['a', 'c']) };
      const questions: ComposedQuestion[] = [];
      for (let index = 0; index < 8; index++) {
        const test = (reads: number): Condition =>
          reads === 0 || random() < 0.4
            ? pick([
                organizationIs('tier', pick(['free', 'pro'])),
                answered('actor:User.role', { operator: 'equals', bind: 'mine' }),
              ])
            : answered(`q${Math.floor(random() * reads)}`, {
                operator: pick(['equals', 'notEquals', 'contains']),
                ...pick([
                  { value: pick(['a', 'b']) },
                  { path: pick(['context:Organization.plan', 'actor:User.role']) },
                  { bind: 'mine' },
                  { operator: pick(['in', 'notIn']), path: 'actor:User.picks' },
                ]),
              });
        const nested = (depth: number, reads = index): Condition => {
          if (depth === 0 || random() < 0.4) return test(reads);
          const arm = () => nested(depth - 1, reads);
          return pick<() => Condition>([
            () => ({ all: [arm(), arm()] }),
            () => ({ any: [arm(), arm()] }),
            () => ({ [pick(['all', 'any'])]: [] }) as unknown as Condition,
            () => ({ if: arm(), then: arm() }),
            () => ({ if: arm(), then: arm(), else: arm() }),
          ])();
        };
        const condition = () => (random() < 0.4 ? undefined : nested(2));
        const conditions = condition();
        const required = condition();
        const rest = {
          ...(conditions !== undefined && { conditions }),
          ...(required !== undefined && { required }),
          ...(random() < 0.4 && { reask: random() < 0.3 ? true : nested(2, 8) }),
        };
        const id = `q${index}`;
        const options = { a: condition(), b: condition(), c: condition() };
        const withDefault = (question: ComposedQuestion, value: AnswerValue) =>
          random() < 0.4 ? { ...question, default: value } : question;
        questions.push(
          pick([
            withDefault(text(id, rest), pick(['a', 'b'])),
            withDefault(checkbox(id, rest), pick([true, false])),
            withDefault(choice(id, options, rest), pick(['a', 'b'])),
            withDefault(choice(id, options, { ...rest, ...several }), pick([['a'], ['b', 'a']])),
          ]),
        );
      }
      const draft: Record<string, unknown> = {};
      for (const { key, type } of questions.filter(() => random() < 0.8))
        draft[key] =
          type === 'String[]'
            ? ['a', 'b', 'c'].filter(() => random() < 0.5)
            : pick<unknown>(type === 'Boolean' ? [true, false, null] : ['a', 'b', 'c', null]);

      const given = { 'context:Organization': organization, 'actor:User': user };
      const form = buildForm({
        questions: questions.toReversed(),
        actor: { model: 'User', record: user },
        context: { Organization: organization },
        bindings,
      });
      expect(JSON.stringify(form)).not.toMatch(/Organization|User|bind/);

      const locked = form.questions.filter(({ reask }) => reask === false).map(({ key }) => key);
      const rules = expected(questions, draft, given, bindings, locked);
      expect(rules.wronglyLocked).toEqual([]);
      const page = displayForm({ form, draft });
      expect(page.answers).toEqual(rules.answers as never);
      const shown = page.questions.filter(({ status }) => status === 'shown');
      expect(shown.map(({ key }) => key).toReversed()).toEqual(rules.shown);
      expect(page.issues.map(({ key }) => key).toReversed()).toEqual(rules.missing);
      expect(displayForm({ form, draft: page.answers })).toEqual(page);
    }
  });
});
