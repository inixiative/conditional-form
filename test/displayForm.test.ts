import { describe, expect, test } from 'bun:test';
import { type Condition, check } from '@inixiative/json-rules';
import { attempt } from 'es-toolkit';
import { get, has, set } from 'es-toolkit/compat';
import {
  type AnswerValue,
  type ComposedQuestion,
  composeFreeForm,
  type DisplayedForm,
  type DisplayedQuestion,
  displayForm,
  type Question,
  type ServeFormOptions,
  serveForm,
  type ValueType,
} from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, several, text } from './fixtures';

const ofType = (key: string, type: ValueType) => text(key, { type });
const range = (key: string, type: ValueType = 'Int[]') => text(key, { type, input: 'range' });

const display = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  given: Pick<ServeFormOptions, 'actor' | 'context' | 'bindings'> = {},
) => displayForm({ form: serveForm({ questions, ...given }), draft });

const questionIn = (form: DisplayedForm, key: string): DisplayedQuestion => {
  const question = form.questions.find((each) => each.key === key);
  if (!question) throw new Error(`no question ${key}`);
  return question;
};

describe('displayForm', () => {
  test('keeps a hidden answer in the draft and out of what is sent', () => {
    const questions = [checkbox('leaving'), text('why', { conditions: answerIs('leaving', true) })];
    const draft = Object.freeze({ leaving: false, why: 'moving' });
    expect(display(questions, draft).data).toEqual({ leaving: false });
    expect(display(questions, { ...draft, leaving: true }).data).toEqual({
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
    text('country'),
    delivery,
    text('note', { conditions: answerIs('delivery', 'post') }),
  ];

  test('offers the options that apply', () => {
    const form = display(shipping, { country: 'US', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'shown', value: 'express' });
    expect(form.data).toEqual({ country: 'US', delivery: 'express' });
  });

  test('hides a single option, sends it, and lets later conditions read it', () => {
    const form = display(shipping, { country: 'FR', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'automatic', value: 'post' });
    expect(form.data).toEqual({ country: 'FR', delivery: 'post' });
    expect(questionIn(form, 'note').status).toBe('shown');
  });

  test('sends nothing when no option is left, even if required', () => {
    const form = display([text('country'), { ...delivery, required: true }], { country: 'JP' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'hidden', value: undefined });
    expect(form).toMatchObject({ data: { country: 'JP' }, valid: true });
  });

  test('treats an answer that is no longer offered as unanswered', () => {
    const questions = [
      checkbox('tall'),
      choice('size', { s: undefined, m: undefined, l: answerIs('tall', true) }, { required: true }),
    ];
    const form = display(questions, { size: 'l', tall: false });
    expect(form.data).toEqual({ tall: false });
    expect(form.issues).toEqual([{ key: 'size', code: 'required' }]);
  });

  test('keeps showing a choose-several question with one option left', () => {
    const extras = choice('extras', { gift: undefined }, several);
    expect(questionIn(display([extras], {}), 'extras')).toMatchObject({
      status: 'shown',
      value: [],
    });
    expect(display([extras], { extras: ['gift', 'gone'] }).data).toEqual({ extras: ['gift'] });
  });

  test('reads a checkbox as true or false, and needs a tick when required', () => {
    const agree = checkbox('agree', { required: true });
    expect(display([agree], {})).toMatchObject({ data: { agree: false }, valid: false });
    expect(display([agree], { agree: true }).valid).toBe(true);
  });

  test('requires what the answers above ask for', () => {
    const required = answered('email', { operator: 'exists' });
    const questions = [text('email'), text('phone', { required })];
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
      display(questions, draft, { actor: { model: 'User', record: { role } } }).data;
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
        data: { a: entered },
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
      expect([form.data, form.issues]).toEqual([{}, issues] as never);
    });

  test('takes a range of numbers or dates', () => {
    const questions = [range('a'), range('b', 'DateTime[]')];
    const draft = { a: [8, 8], b: ['2027-03-01', '2027-03-05'] };
    expect(display(questions, draft)).toMatchObject({ valid: true, data: draft });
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

  test('takes ids as keys, and stops counting an answer once its question hides', () => {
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
    expect(display(questions, { ...draft, [role]: 'admin' }).data).toEqual({
      [role]: 'admin',
      [tools]: ['bi'],
    });
    expect(display(questions, { ...draft, [role]: 'buyer' }).data).toEqual({
      [role]: 'buyer',
      why: 'x',
    });
  });

  test('answers with the id of an option, and with its value when it has none', () => {
    const plan = text('plan', {
      input: 'select',
      options: [
        { id: 'opt-1', value: 5, label: 'Five', conditions: true },
        { value: 'none', label: 'None', conditions: true },
      ],
    });
    const questions = [plan, text('why', { conditions: answerIs('plan', 'opt-1') })];
    const answerWith = (value: unknown) => display(questions, { plan: value, why: 'x' }).data;
    expect(answerWith('opt-1')).toEqual({ plan: 'opt-1', why: 'x' });
    expect(answerWith('none')).toEqual({ plan: 'none' });
    expect(answerWith(5)).toEqual({});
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
      expect(display(questions, { meta, seats: 3, b: 'x' }).data).toEqual({
        meta,
        seats: 3,
      } as never);
    });

  test('fails only the test that an answer breaks, as the served form does', () => {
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
    expect(form.data).toMatchObject({ b: 'x' });
  });

  test('takes a draft that is nothing, or nested too deep to read', () => {
    const questions = [text('a', { required: true })];
    const form = serveForm({ questions });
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
    const questions = [checkbox('tall'), checkbox('unsure'), { ...size, ...asked }];

    test('is sent without being shown, whatever the page sends', () => {
      const form = display([text('source', { default: 'web' })], { source: 'forged' });
      expect(questionIn(form, 'source')).toMatchObject({ status: 'automatic', value: 'web' });
      expect(form.data).toEqual({ source: 'web' });
      expect(display([checkbox('a', { default: false, required: true })], {})).toMatchObject({
        valid: true,
        data: { a: false },
      });
    });

    test('is filled in when the question is asked again, and can be changed', () => {
      const draft = { tall: true, unsure: true };
      const size = (form: DisplayedForm) => questionIn(form, 'size');
      expect(size(display(questions, draft))).toMatchObject({ status: 'shown', value: 'l' });
      const changed = display(questions, { ...draft, size: 's' });
      expect(size(changed)).toMatchObject({ status: 'shown', value: 's' });
      const sure = display(questions, { ...draft, unsure: false, size: 's' });
      expect(size(sure)).toMatchObject({ status: 'automatic', value: 'l' });
      expect(sure.data).toMatchObject({ size: 'l' });
      const cleared = display(questions, { ...draft, size: null });
      expect(size(cleared)).toMatchObject({ status: 'shown', issue: 'required' });
    });

    test('is sent whatever the page sends, until its question is asked again', () => {
      const reask = answerIs('b', 'x');
      const questions = [
        text('b'),
        text('a', { type: 'Int', default: 1, reask }),
        checkbox('c', { default: true, reask }),
      ];
      const junk = { a: 'junk', c: 'junk' };
      expect(display(questions, junk)).toMatchObject({ valid: true, data: { a: 1, c: true } });
      expect(display(questions, { ...junk, b: 'x' }).issues).toEqual([
        { key: 'a', code: 'invalidType' },
        { key: 'c', code: 'invalidType' },
      ]);
    });

    test('is asked again for an answer above', () => {
      const questions = [text('b'), text('a', { default: 'x', reask: answerIs('b', 'no') })];
      expect(questionIn(display(questions, { b: 'yes' }), 'a').status).toBe('automatic');
      expect(questionIn(display(questions, { b: 'no' }), 'a').status).toBe('shown');
    });

    test('stays cleared on the server', () => {
      const again = [text('a', { default: 'x', reask: true })];
      const page = display(again, { a: '' });
      expect(page.data).toEqual({ a: null });
      expect(display(again, page.data)).toEqual(page);
      const exists = answered('a', { operator: 'exists' });
      expect(
        questionIn(display([...again, text('b', { conditions: exists })], { a: null }), 'b').status,
      ).toBe('hidden');
    });

    test('is the answer while the one entered is not offered, and that one comes back', () => {
      const isInEu = answerIs('region', 'eu');
      const asked = { default: 'post', reask: true };
      const shipping = choice('ship', { post: undefined, rail: isInEu, air: undefined }, asked);
      const isRail = text('platform', { conditions: answerIs('ship', 'rail') });
      const questions = [text('region'), shipping, isRail];
      const draft = { ship: 'rail', platform: '9' };
      const inUs = display(questions, { ...draft, region: 'us' });
      expect(questionIn(inUs, 'ship')).toMatchObject({ status: 'shown', value: 'post' });
      expect(inUs.data).toEqual({ region: 'us', ship: 'post' });
      expect(display(questions, { ...draft, region: 'eu' }).data).toEqual({
        ...draft,
        region: 'eu',
      });
      for (const ship of [null, ''])
        expect(display(questions, { region: 'us', ship }).data).toEqual({
          region: 'us',
          ship: null,
        });
    });

    test('is the answer once none of several is offered', () => {
      const asked = { ...several, default: ['a'], reask: true };
      const is = (key: string) => answerIs(key, true);
      const toppings = choice('of', { a: undefined, b: is('hasB'), c: is('hasC') }, asked);
      const questions = [checkbox('hasB'), checkbox('hasC'), toppings];
      const answer = (hasB: boolean, hasC: boolean, of: string[] = ['b', 'c']) =>
        questionIn(display(questions, { hasB, hasC, of }), 'of').value;
      expect(answer(true, true)).toEqual(['b', 'c']);
      expect(answer(true, false)).toEqual(['b']);
      expect(answer(false, false)).toEqual(['a']);
      expect(answer(false, false, [])).toEqual([]);
    });

    test('that is not offered is not used', () => {
      const three = {
        ...size,
        options: [...(choice('_', { m: undefined }).options ?? []), ...(size.options ?? [])],
      };
      const questions = [checkbox('tall'), { ...three, default: 'l' }];
      const form = display(questions, { tall: false });
      expect(questionIn(form, 'size')).toMatchObject({ status: 'shown', issue: 'required' });
      expect(display(questions, { tall: true }).data).toEqual({ size: 'l', tall: true });
    });
  });

  describe('a write-in', () => {
    const source = {
      key: 'source',
      type: 'String',
      input: 'select',
      label: 'Source',
      options: ['friend', { value: 'event', label: 'Event' }, { value: 'other', label: 'Other' }],
    } as const;
    const writeInFor = (key: string, option: string): Question => ({
      key,
      type: 'String',
      input: 'text',
      label: key,
      required: true,
      writeInFor: { question: 'source', option },
    });
    const writeIns = [writeInFor('sourceEvent', 'event'), writeInFor('sourceOther', 'other')];
    const written = { sourceEvent: 'Spring fair', sourceOther: 'A podcast' };
    const one = composeFreeForm([source, ...writeIns]);
    const many = composeFreeForm([
      { ...source, type: 'String[]', input: 'checkboxes' },
      ...writeIns,
    ]);

    test('has an answer of its own for each option chosen, which comes back with the option', () => {
      const answersTo = (...source: string[]) => display(many, { source, ...written }).data;
      const { sourceEvent, sourceOther } = written;
      expect(answersTo('event', 'other')).toEqual({ source: ['event', 'other'], ...written });
      expect(answersTo('other')).toEqual({ source: ['other'], sourceOther });
      expect(answersTo('friend')).toEqual({ source: ['friend'] });
      expect(answersTo('friend', 'event')).toEqual({ source: ['friend', 'event'], sourceEvent });
      expect(display(one, { source: 'event', ...written }).data).toEqual({
        source: 'event',
        sourceEvent,
      });
      expect(display(one, { source: 'friend', ...written }).data).toEqual({ source: 'friend' });
    });

    test('is required by itself, and says which option to draw it under', () => {
      const displayed = display(many, { source: ['event', 'other'], sourceEvent: 'Spring fair' });
      expect(displayed.issues).toEqual([{ key: 'sourceOther', code: 'required' }]);
      expect(questionIn(displayed, 'sourceOther')).toMatchObject({
        status: 'shown',
        writeInFor: { question: 'source', option: 'other' },
      });
      expect(display(many, {}).valid).toBe(true);
    });

    test('is asked by itself when its option is a default', () => {
      const displayed = display(
        composeFreeForm([{ ...source, default: 'other' }, ...writeIns]),
        {},
      );
      expect(questionIn(displayed, 'source')).toMatchObject({ status: 'automatic' });
      expect(questionIn(displayed, 'sourceOther')).toMatchObject({
        status: 'shown',
        required: true,
      });
    });
  });

  test('sends no blanks', () => {
    const questions = [text('a'), ofType('b', 'String[]'), ofType('c', 'String[]')];
    expect(display(questions, { a: '  ', b: ['x', '', ' '], c: [''] }).data).toEqual({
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
      text('b'),
      choice('a', { x: answerIs('b', 'y') }, { conditions: answerIs('b', 'y'), default: 'x' }),
    ];
    expect(JSON.stringify(display(questions, { b: 'y' }))).not.toMatch(/conditions|reask|default/);
  });

  test('reads the clock it is given, and the current time without one', () => {
    const conditions = answered('day', { dateOperator: 'before', value: { ago: { days: 3 } } });
    const questions = [ofType('day', 'DateTime'), text('b', { conditions })];
    const form = serveForm({ questions });
    const draft = { day: '2020-01-01', b: 'x' };
    const now = new Date('2020-01-02T00:00:00Z');
    expect(displayForm({ form, draft }).data).toEqual(draft);
    expect(displayForm({ form, draft, now }).data).toEqual({ day: '2020-01-01' });
  });

  test('reads the answers of a list one by one', () => {
    const isB = { field: '$', operator: 'equals', value: 'b' };
    const conditions = answered('teams', { arrayOperator: 'any', condition: isB });
    const teams = choice('teams', { a: undefined, b: undefined }, several);
    const questions = [teams, text('why', { conditions })];
    expect(questionIn(display(questions, { teams: ['a', 'b'] }), 'why').status).toBe('shown');
    expect(questionIn(display(questions, { teams: ['a'] }), 'why').status).toBe('hidden');
  });

  test('puts an answer where its key says, for conditions and for the record', () => {
    const questions = [
      ofType('configuration.rounds', 'Int'),
      text('note', { conditions: answerIs('configuration.rounds', 5) }),
    ];
    const draft = { configuration: { rounds: 5 }, note: 'x' };
    expect(display(questions, draft).data).toEqual(draft);
    // One shape only: a key with a dot in it is not an answer.
    expect(display(questions, { 'configuration.rounds': 5, note: 'x' }).data).toEqual({});
  });

  for (const date of ['2024-02-31', '2023-02-29', '2024-13-01', '2024-1-1', 'soon'])
    test(`refuses ${date} as a date, with a condition on it`, () => {
      const early = answered('on', { dateOperator: 'before', value: '2026-01-01' });
      const questions: ComposedQuestion[] = [
        ofType('on', 'DateTime'),
        text('why', { conditions: early }),
      ];
      const form = display(questions, { on: date, why: 'x' });
      expect(form.data).toEqual({});
      expect(form.issues).toEqual([{ key: 'on', code: 'invalidType' }]);
      expect(display(questions, { on: '2024-02-29', why: 'x' }).data).toEqual({
        on: '2024-02-29',
        why: 'x',
      });
    });
});

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

/** The rules written out again, plainly. */
const expected = (
  questions: ComposedQuestion[],
  draft: Record<string, unknown>,
  given: Record<string, unknown>,
  bindings: ServeFormOptions['bindings'],
) => {
  const data: Record<string, unknown> = {};
  const record: Record<string, unknown> = {};
  const passes = (test: Condition) =>
    attempt(() => check(test, { ...given, ...record }, { bindings }))[1] === true;
  const holds = (condition: Condition): boolean => {
    const { all, any, if: when, then, else: otherwise = true } = Object(condition);
    if (all) return all.every(holds);
    if (any) return any.some(holds);
    if (when !== undefined) return holds(when) ? holds(then) : holds(otherwise);
    return passes(condition);
  };
  const asked: { question: ComposedQuestion; usesDefault: boolean }[] = [];
  for (const question of questions) {
    const { key, type } = question;
    if (!holds(question.conditions)) continue;
    const offered = question.options?.filter((o) => holds(o.conditions)).map((o) => o.id);
    if (offered?.length === 0) continue;
    const hasDefault = question.default !== undefined;
    const isOffered = [question.default].flat().every((id) => offered?.includes(id as string) ?? 1);
    const usesDefault = hasDefault && isOffered;
    const isEntered = has(draft, key) && !(usesDefault && !holds(question.reask));
    const own = (isEntered ? get(draft, key) : undefined) as string | string[] | undefined;
    const isGone =
      offered && own && own.length > 0 && !offered.some((id) => id && own.includes(String(id)));
    const usesOwn = isEntered && !(isGone && usesDefault);
    const entered = usesOwn ? own : usesDefault ? question.default : undefined;
    let value: unknown = type === 'Boolean' ? entered === true : (entered ?? undefined);
    if (offered && type === 'String[]')
      value = offered.filter((id) => ((entered ?? []) as unknown[]).includes(id));
    else if (offered?.length === 1) value = offered[0];
    else if (offered && !offered.includes(value as string)) value = undefined;
    if (type === 'String[]' || offered?.length !== 1) asked.push({ question, usesDefault });
    if (value !== undefined && !(Array.isArray(value) && value.length === 0)) {
      set(record, key, value);
      set(data, key, value);
    } else if (hasDefault) set(data, key, null);
  }
  const shown = asked
    .map(({ question, usesDefault }) => ({ ...question, usesDefault }))
    .filter(({ reask, usesDefault }) => !usesDefault || holds(reask));
  const missing = shown.filter((each) => holds(each.required) && !get(data, each.key));
  return {
    data,
    shown: shown.map(({ key }) => key),
    missing: missing.map(({ key }) => key),
  };
};

// Some keys go into a record.
const keyOf = (index: number) => (index % 3 === 0 ? `in.q${index}` : `q${index}`);

describe('random forms', () => {
  test('match the rules written out plainly, and the server agrees from the data alone', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const random = seeded(seed);
      const oneOf = <T>(values: readonly T[]): T =>
        values[Math.floor(random() * values.length)] as T;
      const organization = { tier: oneOf(['free', 'pro']), plan: oneOf(['a', 'b', 'z', null]) };
      const user = { role: oneOf(['a', 'b']), teams: oneOf([[], ['a'], ['b', 'c']]) };
      const bindings = { mine: oneOf(['a', 'c']) };
      const questions: ComposedQuestion[] = [];
      for (let index = 0; index < 8; index++) {
        const lists = questions.filter(({ type }) => type === 'String[]').map(({ key }) => key);
        const test = (reads: number): Condition =>
          reads === 0 || random() < 0.4
            ? oneOf([
                organizationIs('tier', oneOf(['free', 'pro'])),
                answered('actor:User.role', { operator: 'equals', bind: 'mine' }),
              ])
            : answered(keyOf(Math.floor(random() * reads)), {
                operator: oneOf(['equals', 'notEquals', 'contains']),
                ...oneOf([
                  { value: oneOf(['a', 'b']) },
                  { path: oneOf(['context:Organization.plan', 'actor:User.role']) },
                  { path: keyOf(Math.floor(random() * reads)) },
                  { bind: 'mine' },
                  { operator: oneOf(['in', 'notIn']), path: oneOf(['actor:User.teams', ...lists]) },
                ]),
              });
        const nested = (depth: number, reads = index): Condition => {
          if (depth === 0 || random() < 0.4) return test(reads);
          const arm = () => nested(depth - 1, reads);
          return oneOf<() => Condition>([
            () => ({ all: [arm(), arm()] }),
            () => ({ any: [arm(), arm()] }),
            () => ({ [oneOf(['all', 'any'])]: [] }) as unknown as Condition,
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
          ...(random() < 0.4 && { reask: random() < 0.3 ? true : nested(2) }),
        };
        const id = keyOf(index);
        const options = { a: condition(), b: condition(), c: condition() };
        const withDefault = (question: ComposedQuestion, value: AnswerValue) =>
          random() < 0.4 ? { ...question, default: value } : question;
        questions.push(
          oneOf([
            withDefault(text(id, rest), oneOf(['a', 'b'])),
            withDefault(checkbox(id, rest), oneOf([true, false])),
            withDefault(choice(id, options, rest), oneOf(['a', 'b'])),
            withDefault(choice(id, options, { ...rest, ...several }), oneOf([['a'], ['b', 'a']])),
          ]),
        );
      }
      const draft: Record<string, unknown> = {};
      for (const { key, type } of questions.filter(() => random() < 0.8))
        set(
          draft,
          key,
          type === 'String[]'
            ? ['a', 'b', 'c'].filter(() => random() < 0.5)
            : oneOf<unknown>(type === 'Boolean' ? [true, false, null] : ['a', 'b', 'c', null]),
        );

      const given = { 'context:Organization': organization, 'actor:User': user };
      const form = serveForm({
        questions,
        actor: { model: 'User', record: user },
        context: { Organization: organization },
        bindings,
      });
      expect(JSON.stringify(form)).not.toMatch(/Organization|User|bind/);

      const rules = expected(questions, draft, given, bindings);
      const page = displayForm({ form, draft });
      expect(page.data).toEqual(rules.data as never);
      const shown = page.questions.filter(({ status }) => status === 'shown');
      expect(shown.map(({ key }) => key)).toEqual(rules.shown);
      expect(page.issues.map(({ key }) => key)).toEqual(rules.missing);
      expect(displayForm({ form, draft: page.data })).toEqual(page);
    }
  });
});
