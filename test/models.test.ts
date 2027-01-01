import { describe, expect, test } from 'bun:test';
import { type Condition, check } from '@inixiative/json-rules';
import {
  type ComposedQuestion,
  composeForm,
  composeFreeForm,
  displayForm,
  type ServeFormOptions,
  serveForm,
  validateForm,
} from '../src';
import { answered, answerIs, choice, several, text } from './fixtures';

const templates = [
  { id: 't1', isPro: true, team: 'a', seats: 5, tags: ['x'] },
  { id: 't2', isPro: false, team: 'b', seats: 9, tags: [] },
  { id: 't3', isPro: true, team: 'b', seats: 20, tags: ['x', 'y'] },
];
const actor = { model: 'User', record: { team: 'a' } };
const model = 'Template';
const template = choice('templateId', { t1: undefined, t2: undefined, t3: undefined }, { model });
const templateIds = { ...template, ...several, key: 'templateIds' };

const picked = (field: string, rest: Record<string, unknown>) =>
  answered(`context:Template.${field}`, rest);
const isPro = picked('isPro', { operator: 'equals', value: true });
const isOnMyTeam = picked('team', { operator: 'equals', path: 'actor:User.team' });
const each = (arrayOperator: string, condition: Condition, rest = {}) =>
  answered('context:Template', { arrayOperator, condition, ...rest });
const eachIsPro = each('all', answerIs('isPro', true));

const serve = (questions: ComposedQuestion[], given: Partial<ServeFormOptions> = {}) =>
  serveForm({ questions, actor, context: { Template: templates }, ...given } as ServeFormOptions);
const served = (conditions: Condition, picker = template) =>
  serve([picker, text('why', { conditions })]).questions[1]?.conditions;

describe('a rule about the row that was picked', () => {
  test('reaches the browser as one about the pick, and no row does', () => {
    const form = serve([template, text('why', { conditions: isPro })]);
    expect(form.questions[1]?.conditions).toEqual(
      answered('templateId', { operator: 'in', value: ['t1', 't3'] }),
    );
    expect(JSON.stringify(form)).not.toMatch(/Template|isPro|seats/);
  });

  test('can compare the row with the actor', () => {
    expect(served(isOnMyTeam)).toEqual(answered('templateId', { operator: 'in', value: ['t1'] }));
  });

  test('can go in every condition', () => {
    const size = choice('size', { s: undefined, m: isPro }, { required: isPro, reask: isPro });
    const [, question] = serve([template, size]).questions;
    const isT1orT3 = answered('templateId', { operator: 'in', value: ['t1', 't3'] });
    expect(question).toMatchObject({ required: isT1orT3, reask: isT1orT3 });
    expect(question?.options?.map(({ conditions }) => conditions)).toEqual([true, isT1orT3]);
  });

  test('can stand beside a test of another answer', () => {
    const conditions = { all: [isPro, answerIs('size', 'm')] };
    const questions = [template, text('size'), text('why', { conditions })];
    expect(serve(questions).questions[2]?.conditions).toEqual({
      all: [answered('templateId', { operator: 'in', value: ['t1', 't3'] }), answerIs('size', 'm')],
    });
  });

  test('is settled when every row answers it the same', () => {
    expect(served(picked('seats', { operator: 'greaterThan', value: 100 }))).toBeUndefined();
    expect(served(picked('seats', { operator: 'notEquals', value: 100 }))).toBe(true);
  });

  test('fails for a row whose date can not be read, and only for that one', () => {
    const isOld = picked('madeOn', { dateOperator: 'before', value: '2026-06-01' });
    const rows = [
      { id: 't1', madeOn: 'soon' },
      { id: 't2', madeOn: '2026-05-01' },
    ];
    const form = serveForm({
      questions: [template, text('why', { conditions: isOld })],
      context: { Template: rows },
    });
    expect(form.questions[1]?.conditions).toEqual(
      answered('templateId', { operator: 'in', value: ['t2'] }),
    );
  });

  test('counts an option without a row, such as a write-in, as one with nothing in it', () => {
    const [source, writeIn, why] = composeFreeForm([
      {
        key: 'templateId',
        type: 'String',
        input: 'select',
        label: 'Template',
        model,
        options: [
          { id: 't1', label: 'One' },
          { id: 'other', label: 'Other' },
        ],
      },
      {
        key: 'otherTemplate',
        type: 'String',
        input: 'text',
        label: 'Which one?',
        writeInFor: { question: 'templateId', option: 'other' },
      },
      { key: 'why', type: 'String', input: 'text', label: 'Why', conditions: isPro },
    ]) as [ComposedQuestion, ComposedQuestion, ComposedQuestion];
    const form = serve([source, writeIn, why]);
    const shownFor = (templateId: string) =>
      displayForm({ form, draft: { templateId } })
        .questions.filter(({ status }) => status === 'shown')
        .map(({ key }) => key);
    expect(shownFor('t1')).toEqual(['templateId', 'why']);
    expect(shownFor('other')).toEqual(['templateId', 'otherTemplate']);
  });

  test('reads no row while nothing is picked, and an empty one for an option without a row', () => {
    const picker = choice('templateId', { t1: undefined, constructor: undefined }, { model });
    const form = serve([
      picker,
      text('row', { conditions: answered('context:Template', { operator: 'exists' }) }),
      text('name', { conditions: picked('name', { operator: 'exists' }) }),
    ]);
    const statusesFor = (templateId?: string) =>
      displayForm({ form, draft: { templateId } }).questions.map(({ status }) => status);
    expect(statusesFor()).toEqual(['shown', 'hidden']);
    expect(statusesFor('constructor')).toEqual(['shown', 'shown']);
  });

  test('finds rows with a number as their id', () => {
    const picker = text('templateId', {
      type: 'Int',
      model,
      options: [1, 2].map((id) => ({ id, label: `${id}`, conditions: true })),
    });
    const context = { Template: [{ id: 1, isPro: true }, { id: 2 }] };
    const form = serve([picker, text('why', { conditions: isPro })], { context });
    expect(form.questions[1]?.conditions).toEqual(
      answered('templateId', { operator: 'in', value: [1] }),
    );
  });

  test('takes one record as the only row, and reads as empty without any', () => {
    const questions = [template, text('why', { conditions: isPro })];
    const keysWith = (context: ServeFormOptions['context']) =>
      serve(questions, { context }).questions.map(({ key }) => key);
    expect(keysWith({ Template: { id: 't1', isPro: true } })).toEqual(['templateId', 'why']);
    expect(keysWith({})).toEqual(['templateId']);
  });

  test('reads two models apart', () => {
    const backup = { ...template, key: 'backupId', model: 'Backup' };
    const conditions = answerIs('context:Backup.isPro', true);
    const form = serve([template, backup, text('why', { conditions })], {
      context: { Template: templates, Backup: [{ id: 't2', isPro: true }] },
    });
    expect(form.questions[2]?.conditions).toEqual(
      answered('backupId', { operator: 'in', value: ['t2'] }),
    );
  });

  test('takes the model from a stored question', () => {
    const question = {
      ...{ key: 'templateId', type: 'String', input: 'select', label: 'Template', model },
      options: [{ id: 't1', label: 'One' }],
    };
    expect(composeForm({ formQuestions: [{ question }] })[0]?.model).toBe(model);
  });

  test('can read a list of rows that no question picks from', () => {
    const form = serve([text('why', { conditions: each('any', answerIs('isPro', true)) })]);
    expect(form.questions[0]?.conditions).toBe(true);
  });
});

describe('is refused', () => {
  const why = (conditions: Condition) => text('why', { conditions });
  const seats = text('seats', { type: 'Int', input: 'number' });
  const refused: Record<string, [ComposedQuestion[], string]> = {
    'above the question that picks it': [
      [why(isPro), template],
      'why reads templateId, which is not above it',
    ],
    'in an option of the question that picks it': [
      [choice('templateId', { t1: isPro }, { model })],
      'templateId reads templateId, which is not above it',
    ],
    'when it reads another answer too': [
      [template, seats, why(picked('seats', { operator: 'lessThan', path: 'seats' }))],
      'why compares the Template picked in templateId with the answer to seats',
    ],
    'when it reads another answer from inside a list': [
      [
        seats,
        templateIds,
        why(each('any', answered('seats', { operator: 'lessThan', path: '$$.seats' }))),
      ],
      'why compares the Template picked in templateIds with the answer to seats',
    ],
    'when it reads two picked rows': [
      [
        template,
        { ...template, key: 'backupId', model: 'Backup' },
        why(picked('team', { operator: 'equals', path: 'context:Backup.team' })),
      ],
      'why compares the Template picked in templateId with the answer to backupId',
    ],
    'when two questions pick from one model': [
      [template, { ...template, key: 'backupId' }],
      'templateId and backupId both pick a Template',
    ],
    'when the question has no options': [
      [text('templateId', { model })],
      'templateId picks a Template, so it needs options',
    ],
    'when the model is no name': [
      [{ ...template, model: 5 as never }],
      'the model of templateId must be a name',
    ],
    'when one pick is read as several': [
      [template, why(eachIsPro)],
      'templateId takes one pick, so why must read context:Template without an arrayOperator',
    ],
    'when several picks are read as one': [
      [templateIds, why(isPro)],
      'templateIds takes several picks, so why must read context:Template with an arrayOperator',
    ],
    'when several picks are read from inside another list': [
      [
        templateIds,
        why(
          answered('actor:User.teams', {
            arrayOperator: 'any',
            condition: answered('$', { operator: 'equals', path: '$$.context:Template.team' }),
          }),
        ),
      ],
      'must read context:Template with an arrayOperator',
    ],
    'when several picks are put in order': [
      [
        templateIds,
        why(each('any', answerIs('isPro', true), { orderBy: [{ seats: 'asc' }], take: 1 })),
      ],
      'without an order',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(name, () => {
      expect(() => validateForm(questions)).toThrow(message);
    });
});

describe('a rule about several picked rows', () => {
  test('counts a pick without a row as one with nothing in it', () => {
    const picker = {
      ...choice('templateIds', { t1: undefined, other: undefined }, several),
      model,
    };
    const isNotPro = answered('isPro', { operator: 'notEquals', value: true });
    const form = serve([picker, text('why', { conditions: each('any', isNotPro) })]);
    const statusFor = (templateIds: string[]) =>
      displayForm({ form, draft: { templateIds } }).questions[1]?.status;
    expect(statusFor(['t1'])).toBe('hidden');
    expect(statusFor(['t1', 'other'])).toBe('shown');
  });

  test('keeps its arrayOperator, and asks of each pick whether it is one that passes', () => {
    expect(served(eachIsPro, templateIds)).toEqual(
      answered('templateIds', {
        arrayOperator: 'all',
        condition: { field: '$', operator: 'in', value: ['t1', 't3'] },
      }),
    );
  });
});

describe('an option this person can not have', () => {
  const isAdmin = answerIs('actor:User.role', 'admin');
  const options = { t1: isAdmin, t2: undefined, t3: undefined };
  const anyIsPro = each('any', answerIs('isPro', true));

  test('is not named by a rule about one pick, or about several', () => {
    expect(served(isPro, choice('templateId', options, { model }))).toEqual(
      answered('templateId', { operator: 'in', value: ['t3'] }),
    );
    expect(served(anyIsPro, choice('templateIds', options, { ...several, model }))).toEqual(
      answered('templateIds', {
        arrayOperator: 'any',
        condition: { field: '$', operator: 'in', value: ['t3'] },
      }),
    );
  });

  test('counts no row as picked when its whole question is left out', () => {
    const picker = { ...templateIds, conditions: isAdmin };
    expect(serve([picker, text('why', { conditions: anyIsPro })]).questions).toEqual([]);
  });

  test('is not named when its whole question is left out', () => {
    const picker = { ...template, conditions: isAdmin };
    const isOther = answered('templateId', { operator: 'equals', path: 'other' });
    const why = text('why', { conditions: { any: [isPro, isOther] } });
    const form = serve([picker, text('other'), why]);
    expect(form.questions.map(({ key }) => key)).toEqual(['other', 'why']);
    expect(JSON.stringify(form)).not.toMatch(/t1|t3/);
  });
});

describe('every rule about picked rows', () => {
  const tests = [
    answerIs('isPro', true),
    answered('isPro', { operator: 'notEquals', value: true }),
    answered('seats', { operator: 'greaterThan', value: 100 }),
    answered('seats', { operator: 'lessThan', value: 10 }),
    answered('nothing', { operator: 'notExists' }),
    answered('tags', { operator: 'contains', value: 'y' }),
    answered('tags', { arrayOperator: 'any', condition: answerIs('$', 'x') }),
  ];
  const mine = (path: string) => answered('team', { operator: 'equals', path });
  const rowsOf = (ids: readonly string[]) =>
    ids.map((id) => templates.find((row) => row.id === id) as (typeof templates)[number]);
  const isShown = (questions: ComposedQuestion[], draft: Record<string, unknown>) =>
    displayForm({ form: serve(questions), draft }).questions.some(
      ({ key, status }) => key === 'why' && status === 'shown',
    );
  /** The rule as it was written, checked on the rows themselves. */
  const holds = (condition: Condition, Template: unknown) =>
    check(condition, { 'actor:User': actor.record, 'context:Template': Template } as never) ===
    true;

  test('gives what the row itself gives, for each pick and for none', () => {
    const anchored = [...tests, mine('actor:User.team')].map((each) => {
      const { field, ...rest } = each as { field: string };
      return picked(field, rest);
    });
    const combined = anchored.flatMap((one) =>
      anchored.map((other) => ({ any: [{ all: [one, other] }, isOnMyTeam] }) as Condition),
    );
    for (const conditions of [...anchored, ...combined])
      for (const id of [undefined, 't1', 't2', 't3']) {
        const questions = [template, text('why', { conditions })];
        const row = id && rowsOf([id])[0];
        expect(isShown(questions, { templateId: id })).toBe(holds(conditions, row));
      }
  });

  test('gives what the rows themselves give, for any number of picks', () => {
    const counts = [
      ['any'],
      ['all'],
      ['none'],
      ['atLeast', { count: 2 }],
      ['atMost', { count: 1 }],
      ['exactly', { count: 1 }],
    ] as const;
    const picks = [undefined, [], ['t1'], ['t2'], ['t1', 't2'], ['t1', 't3'], ['t1', 't2', 't3']];
    const parts = [...tests, mine('$$.actor:User.team')];
    for (const [operator, count] of counts)
      for (const part of parts)
        for (const filter of [undefined, ...parts])
          for (const ids of picks) {
            const conditions = each(operator, part, { ...count, ...(filter && { filter }) });
            const questions = [templateIds, text('why', { conditions })];
            const rows = ids && rowsOf(ids);
            expect(isShown(questions, { templateIds: ids })).toBe(holds(conditions, rows));
          }
  });
});
