import { describe, expect, test } from 'bun:test';
import { type Condition, createLens } from '@inixiative/json-rules';
import {
  buildForm,
  checkDefinition,
  type FormDefinition,
  FormDefinitionError,
  type FormQuestion,
  questionsToFieldMap,
  type ValueType,
} from '../src';
import { answered, answerIs, choice, several, text } from './fixtures';

const problemsOf = (
  questions: FormQuestion[],
  options = {},
  customInputs: FormDefinition['customInputs'] = {},
) => {
  try {
    checkDefinition({ id: 'form', questions, customInputs }, options);
  } catch (error) {
    if (error instanceof FormDefinitionError) return error.issues;
    throw error;
  }
  return [];
};

describe('checkDefinition', () => {
  test('orders a question after the ones that decide it, wherever they are shown', () => {
    const { evaluationOrder } = buildForm({
      definition: {
        id: 'form',
        questions: [text('early', { showWhen: answerIs('late', 'yes') }), text('late')],
      },
      context: {},
    });
    expect(evaluationOrder).toEqual(['late', 'early']);
  });

  test('refuses questions that decide each other, through an option too', () => {
    const [issue] = problemsOf([
      text('a', { showWhen: answerIs('b', 'x') }),
      choice('b', { x: undefined, y: answerIs('a', 'go') }),
    ]);
    expect(issue).toMatchObject({ code: 'cycle', message: expect.stringContaining('a reads b') });
  });

  test('refuses an option that reads its own question', () => {
    const [issue] = problemsOf([choice('a', { x: undefined, y: answerIs('a', 'x') })]);
    expect(issue?.code).toBe('cycle');
  });

  test('lets two questions require each other', () => {
    const isAnswered = { operator: 'exists' };
    expect(
      problemsOf([
        text('a', { requiredWhen: answered('b', isAnswered) }),
        text('b', { requiredWhen: answered('a', isAnswered) }),
      ]),
    ).toEqual([]);
  });

  test('refuses unknown questions and duplicate keys, all at once', () => {
    const issues = problemsOf([text('a'), text('a'), text('b', { showWhen: answerIs('gone', 1) })]);
    expect(issues.map(({ code }) => code)).toEqual(['duplicateKey', 'unknownQuestion']);
  });

  const number = (key: string, type: ValueType = 'Int') =>
    text(key, { type, input: type === 'IntRange' ? 'numberRange' : 'number' });
  const range = number('players', 'IntRange');
  const day = text('day', { type: 'Date', input: 'date' });
  const days = text('days', { type: 'DateTimeRange', input: 'dateTimeRange' });
  const refused: Record<string, [FormQuestion, Record<string, unknown>, string]> = {
    'text as a date': [
      text('a'),
      { field: 'a', dateOperator: 'before', value: '2026-01-01' },
      'compares a, a String, as a date',
    ],
    'text with a number': [
      text('a'),
      { field: 'seats', operator: 'equals', path: 'a' },
      'compares seats, a Int, with a, a String',
    ],
    'a day with a range of moments': [
      days,
      { field: 'day', dateOperator: 'between', path: 'days' },
      'compares day, a Date, with days, a DateTimeRange',
    ],
    'a number with a range by equals': [
      range,
      { field: 'seats', operator: 'equals', path: 'players' },
      'compares with players, a range, by something other than between',
    ],
    'a number between one number': [
      number('b1'),
      { field: 'seats', operator: 'between', path: 'b1' },
      'looks between b1, which is not a range',
    ],
    'an answer with a pattern from another': [
      text('a'),
      { field: 'day', operator: 'matches', path: 'a' },
      'takes its pattern from the answer to a',
    ],
    'an answer with a list that is not one': [
      text('a'),
      { field: 'a', operator: 'in', path: 'a' },
      'looks in a, which is not a list',
    ],
    'text as a list': [
      text('a'),
      { field: 'a', arrayOperator: 'notEmpty' },
      'reads a, a String, as a list',
    ],
    'the sum of words': [
      text('a', { type: 'String[]', input: 'tags' }),
      { field: 'a', aggregate: { mode: 'sum' }, operator: 'greaterThan', value: 1 },
      'adds up a, a String[], which has no numbers',
    ],
    'a range as one date': [
      text('a', { type: 'DateRange', input: 'dateRange' }),
      { field: 'a', dateOperator: 'before', value: '2026-01-01' },
      'compares a, a range, as one date; read an end of it, such as a.0',
    ],
    'moments as text': [
      text('a', { type: 'DateTime', input: 'dateTime' }),
      { field: 'a', operator: 'lessThan', value: '2026-01-01T00:00:00Z' },
      'compares a DateTime by lessThan, which reads it as text; use dateOperator',
    ],
    'the rows of the context with an answer': [
      text('a'),
      {
        field: 'actor:User.orders',
        aggregate: { mode: 'sum', field: 'total' },
        operator: 'greaterThan',
        path: 'seats',
      },
      'compares a list with the context and an answer in one test',
    ],
    'the context inside a list': [
      text('a', { type: 'String[]', input: 'tags' }),
      {
        field: 'a',
        aggregate: { mode: 'pick' },
        take: 1,
        condition: { field: '$$.actor:User.isAdmin', operator: 'equals', value: true },
        operator: 'exists',
      },
      'compares a list with the context and an answer in one test',
    ],
    'inside an answer that has no parts': [
      text('a'),
      { field: 'a.city', operator: 'equals', value: 'x' },
      'reads city inside a, a String',
    ],
  };
  for (const [name, [asked, showWhen, message]] of Object.entries(refused))
    test(`refuses to compare ${name}`, () => {
      const questions = [
        number('seats'),
        day,
        asked,
        text('z', { showWhen: showWhen as Condition }),
      ];
      expect(problemsOf(questions)).toMatchObject([
        {
          code: 'invalidCondition',
          message: `z: ${message}`,
        },
      ]);
    });

  test('lets a condition read either end of a range, and inside Json', () => {
    const address = text('address', { type: 'Json', input: 'address' });
    const showWhen = {
      all: [
        { field: 'players.0', operator: 'lessThanEquals', value: 16 },
        { field: 'address.country', operator: 'equals', value: 'US' },
      ],
    } as Condition;
    expect(
      problemsOf([range, address, text('b', { showWhen })], {}, { address: ['Json'] }),
    ).toEqual([]);
  });

  test('lets an answer say how many days ago', () => {
    const showWhen = {
      field: 'day',
      dateOperator: 'before',
      value: { ago: { days: { path: 'seats' } } },
    } as Condition;
    expect(problemsOf([day, number('seats'), text('b', { showWhen })])).toEqual([]);
  });

  test('lets a test inside a list read another answer', () => {
    const lines = text('lines', { type: 'Json', input: 'lines' });
    const showWhen = {
      field: 'lines',
      arrayOperator: 'any',
      condition: { field: 'seats', operator: 'greaterThan', path: '$$.seats' },
    } as Condition;
    const questions = [text('b', { showWhen }), lines, number('seats')];
    expect(problemsOf(questions, {}, { lines: ['Json'] })).toEqual([]);
  });

  test('refuses a condition on an option that is not offered', () => {
    const plan = choice('plan', { a: undefined, b: undefined });
    const extras = choice('extras', { gift: undefined }, several);
    const showWhen = {
      any: [
        answered('plan', { operator: 'in', value: ['a', 'c'] }),
        answered('extras', { operator: 'contains', value: 'wrap' }),
        answered('extras', { operator: 'contains', value: 'gift' }),
      ],
    } as Condition;
    expect(
      problemsOf([plan, extras, text('b', { showWhen })]).map(({ message }) => message),
    ).toEqual([
      'b: looks for plan to be "c", which it does not offer',
      'b: looks for extras to be "wrap", which it does not offer',
    ]);
  });

  const invalid: Record<string, [Partial<FormQuestion>, string]> = {
    'an input that does not suit the type': [
      { type: 'Int' },
      "text can't enter a Int without options",
    ],
    'an input that needs options': [
      { input: 'radio' },
      "radio can't enter a String without options",
    ],
    'an option of another type': [
      { type: 'Int', input: 'select', options: [{ value: '3', label: '3' }] },
      'option "3" is not a Int',
    ],
    'a type nobody knows': [{ type: 'choice' as never }, 'choice is not a type of answer'],
    'other without options': [{ other: true }, 'only a String or String[] question with options'],
    'a key with a position in it': [{ key: 'players.0' }, 'its key must be names'],
    'a key that is a prototype': [{ key: '__proto__' }, 'its key must be names'],
    'a key every object has': [{ key: 'toString.y' }, 'its key must be names'],
    'a key that is a scope': [{ key: '$.b' }, 'its key must be names'],
  };
  for (const [name, [rest, message]] of Object.entries(invalid))
    test(`refuses ${name}`, () => {
      const [issue] = problemsOf([text('a', rest)]);
      expect(issue).toMatchObject({
        code: 'invalidQuestion',
        message: expect.stringContaining(message),
      });
    });

  test('takes an input of your own for the types you give it', () => {
    const price = text('price', { type: 'Decimal', input: 'currency' });
    expect(problemsOf([price], {}, { currency: ['Decimal'] })).toEqual([]);
    expect(problemsOf([price], {}, { currency: ['Int'] })).toHaveLength(1);
  });

  test('refuses a question inside the answer of another', () => {
    expect(problemsOf([text('address'), text('address.city')])[0]?.message).toBe(
      'address.city is inside the answer to address',
    );
  });

  test('refuses a binding nobody filled', () => {
    const showWhen = answered('a', { operator: 'equals', bind: 'limit' });
    const [issue] = problemsOf([text('a'), text('b', { showWhen })]);
    expect(issue?.message).toContain('leaves limit unfilled');
  });

  test('validates conditions in the lens, bridged to who is acting', () => {
    const questions = [
      choice('plan', { a: undefined, b: undefined }),
      number('configuration.rounds'),
    ];
    const lens = {
      parent: createLens({
        maps: {
          form: questionsToFieldMap(questions),
          actor: {
            models: {
              User: {
                fields: {
                  role: { kind: 'scalar', type: 'String' },
                  salary: { kind: 'scalar', type: 'Int' },
                },
              },
            },
          },
        },
        bridges: [
          {
            endpoints: [
              { fieldMap: 'form', model: 'Form' },
              { fieldMap: 'actor', model: 'User' },
            ],
            cardinality: 'oneToOne',
          },
        ],
        mapName: 'form',
        model: 'Form',
      }),
      root: {
        relations: {
          'actor:User': { picks: ['role'] },
          configuration: {},
        },
      },
    };
    const problems = (field: string, value: unknown) =>
      problemsOf([...questions, text('z', { showWhen: answerIs(field, value) })], { lens }).length;
    expect(problems('actor:User.role', 'x')).toBe(0);
    expect(problems('plan', 'a')).toBe(0);
    expect(problems('configuration.rounds', 5)).toBe(0);
    expect(problems('configuration.rounds', 'five')).toBe(1);
    expect(problems('actor:User.salary', 5)).toBe(1);
  });
});
