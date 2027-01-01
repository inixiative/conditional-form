import { afterEach, describe, expect, test } from 'bun:test';
import { engineGlobals } from '@inixiative/globals';
import type { Condition } from '@inixiative/json-rules';
import { type ConditionalFormModels, composeForm, composeFreeForm } from '../src';

const is = (field: string, value: string): Condition => ({ field, operator: 'equals', value });
const setModels = (models: ConditionalFormModels) =>
  engineGlobals.set('conditionalForm.models', models);
afterEach(() => engineGlobals.reset());

/** Sales asks for a team. Payroll is another department's, so its condition rules it out. */
const audit = { id: 'audit', label: 'Audit', conditions: is('department', 'sales') };
const payroll = { id: 'payroll', label: 'Payroll', conditions: is('department', 'people') };
const department = {
  key: 'department',
  type: 'String',
  input: 'select',
  label: 'Department',
} as const;
const team = { key: 'team', type: 'String', input: 'select', label: 'Which team?' } as const;

const expected = composeFreeForm([
  { ...department, default: 'sales' },
  { ...team, options: [audit, payroll], required: true },
]);

describe('composeForm', () => {
  test('reads rows that use its own names, in order of position', () => {
    const options = [
      { ...payroll, position: 2 },
      { ...audit, position: 1 },
    ];
    const form = {
      formQuestions: [
        { position: 2, required: true, question: { ...team, options } },
        { position: 1, default: 'sales', question: { ...department, options: [] } },
      ],
    };
    expect(composeForm(form)).toEqual(expected);
  });

  test('reads options kept in a list on the question, under other names', () => {
    setModels({
      form: { columns: { formQuestions: 'fields' } },
      formQuestion: { columns: { position: 'sortOrder', default: 'fixed' } },
      question: { columns: { label: 'prompt', options: 'settings.choices' } },
      option: { columns: { id: 'slug', label: 'name', conditions: 'rule' } },
    });
    const choices = [audit, payroll].map(({ id, label, conditions }) => ({
      slug: id,
      name: label,
      rule: conditions,
    }));
    const { label: prompt, ...rest } = team;
    const form = {
      fields: [
        {
          sortOrder: 2,
          fixed: null,
          required: true,
          question: { ...rest, prompt, settings: { choices } },
        },
        {
          sortOrder: 1,
          fixed: 'sales',
          question: { ...department, prompt: 'Department', settings: null },
        },
      ],
    };
    expect(composeForm(form)).toEqual(expected);
  });

  test('reads a question whose type, input and options are on a row it is related to', () => {
    setModels({
      formQuestion: { columns: { question: 'link.question', required: 'isRequired' } },
      question: {
        columns: {
          key: 'definition.name',
          type: 'definition.kind',
          input: 'definition.kind',
          options: 'definition.options',
        },
        types: { String: ['shortText', 'dropdown'] },
        inputs: { select: 'dropdown' },
      },
    });
    const definition = (name: string, options: object[] | null) => ({
      name,
      kind: 'dropdown',
      options,
    });
    const form = {
      formQuestions: [
        {
          isRequired: false,
          default: 'sales',
          link: {
            question: { ...department, definition: definition('department', null) },
          },
        },
        {
          isRequired: true,
          link: { question: { ...team, definition: definition('team', [audit, payroll]) } },
        },
      ],
    };
    expect(composeForm(form)).toEqual(expected);
  });

  test('carries the ids of the question and of its row on the form', () => {
    const form = { formQuestions: [{ id: 7, question: { ...team, id: 'q1' } }] };
    expect(composeForm(form)).toMatchObject([{ id: 'q1', formQuestionId: 7 }]);
    const [without] = composeForm({ formQuestions: [{ id: 7, question: team }] });
    expect(without).not.toHaveProperty('id');
  });

  test('reads which option a question is the write-in for, by the id of the option', () => {
    const why = { key: 'why', type: 'String', input: 'text', label: 'Why?' };
    const writeInsOf = (writeInFor: unknown, options: unknown[] = [audit, { ...payroll, id: 7 }]) =>
      composeForm({
        formQuestions: [
          { position: 2, question: { ...why, writeInForOptionId: writeInFor } },
          { position: 1, question: { ...team, writeInForOptionId: null, options } },
        ],
      }).map((question) => question.writeInFor);
    setModels({ question: { columns: { writeInFor: 'writeInForOptionId' } } });
    expect(writeInsOf('audit')).toEqual([undefined, { question: 'team', option: 'audit' }]);
    expect(writeInsOf(7)).toEqual([undefined, { question: 'team', option: 7 }]);
    expect(writeInsOf(null)).toEqual([undefined, undefined]);
    const named = { question: 'team', option: 'Audit' };
    expect(writeInsOf(named, ['Audit'])).toEqual([undefined, named]);
    expect(() => writeInsOf('sales')).toThrow(
      'why is the write-in for option sales, which is not on this form',
    );
  });

  test('reads options that are plain text', () => {
    const question = { ...team, options: ['Audit', 'Payroll'] };
    expect(composeForm({ formQuestions: [{ question }] })).toEqual(
      composeFreeForm([{ ...team, options: ['Audit', 'Payroll'] }]),
    );
  });

  test('reads a list of options that mixes objects with text', () => {
    const options = [{ value: 'a', label: 'A' }, 'B', { id: 'none', label: 'None' }];
    expect(composeForm({ formQuestions: [{ question: { ...team, options } }] })).toEqual(
      composeFreeForm([{ ...team, options }]),
    );
  });

  test('reads what a Json column leaves out as absent', () => {
    setModels({ question: { columns: { options: 'settings.choices' } } });
    const [question] = composeForm({ formQuestions: [{ question: { ...team, settings: {} } }] });
    expect(question).not.toHaveProperty('options');
  });

  test('keeps a condition that is false, on either side', () => {
    const never = { ...team, conditions: false };
    for (const row of [{ question: never }, { question: team, conditions: false }])
      expect(composeForm({ formQuestions: [row] })).toMatchObject([{ conditions: false }]);
  });

  test('orders positions as numbers, whatever they are stored as', () => {
    const decimal = (value: number) => ({ valueOf: () => String(value) });
    const positions = [decimal(10), '9', 2n, null, 0];
    const formQuestions = positions.map((position, index) => ({
      position,
      question: { ...team, key: `q${index}` },
    }));
    const keys = composeForm({ formQuestions }).map(({ key }) => key);
    expect(keys).toEqual(['q4', 'q2', 'q1', 'q0', 'q3']);
  });

  test('adds what the form says, and leaves the rows as they were', () => {
    const question = { ...team, description: 'Yours', conditions: is('stage', 'final') };
    const form = {
      formQuestions: [{ question, reask: true, conditions: is('department', 'sales') }],
    };
    const before = structuredClone(form);
    expect(composeForm(form)).toMatchObject([
      {
        description: 'Yours',
        reask: true,
        conditions: { all: [is('stage', 'final'), is('department', 'sales')] },
      },
    ]);
    expect(form).toEqual(before);
  });

  test('takes empty columns as absent, and puts rows without a position last', () => {
    const empty = { description: '', conditions: null };
    const ask = (key: string, position: number | null) => ({
      ...empty,
      position,
      required: null,
      default: null,
      reask: null,
      question: { ...team, ...empty, key, options: null, internalNote: 'secret' },
    });
    const form = { formQuestions: [ask('c', null), ask('b', 1), ask('a', 0)] };
    expect(composeForm(form)).toEqual(
      composeFreeForm(['a', 'b', 'c'].map((key) => ({ ...team, key }))),
    );
  });

  test('notices a column that the settings name and a row does not have', () => {
    setModels({ question: { columns: { conditions: 'rule' } } });
    expect(() => composeForm({ formQuestions: [{ question: team }] })).toThrow(
      'a question has no column rule, which the settings name for conditions',
    );
    const question = { ...team, rule: null };
    expect(composeForm({ formQuestions: [{ question }] })).toEqual(composeFreeForm([team]));
  });

  const row = { question: team };
  const refused: Record<string, [object, string]> = {
    'form questions that were not loaded': [{ id: 1 }, 'a form has no formQuestions'],
    'form questions that are not a list': [{ formQuestions: row }, 'must be a list'],
    'a question that was not loaded': [{ formQuestions: [{}] }, 'a formQuestion has no question'],
    'a question without a label': [
      { formQuestions: [{ question: { ...team, label: null } }] },
      'a question has no label',
    ],
    'options in one piece of text': [
      { formQuestions: [{ question: { ...team, options: 'a,b' } }] },
      'options must be a list',
    ],
    'a position that is not a number': [
      { formQuestions: [row, { ...row, position: 'first' }] },
      'the position first is not a number',
    ],
  };
  for (const [name, [form, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => composeForm(form)).toThrow(message);
    });
});

describe('conditionalForm.models', () => {
  test('takes a model that is left undefined', () => {
    expect(() => setModels({ question: undefined })).not.toThrow();
    expect(() => setModels({ form: { columns: { formQuestions: undefined } } })).not.toThrow();
  });

  const refused: Record<string, [unknown, string]> = {
    'something else': [[], 'must be an object'],
    'a model it does not know': [{ formOption: {} }, 'has no formOption'],
    'a column it does not know': [{ option: { columns: { lable: 'name' } } }, 'no column lable'],
    'a column without a name': [{ option: { columns: { label: '' } } }, 'must name a column'],
    'a setting it does not know': [{ form: { colums: {} } }, 'no setting for colums'],
    'types on another model': [{ option: { types: {} } }, 'no setting for types'],
    'a type that does not exist': [{ question: { types: { Text: 'a' } } }, 'has the type Text'],
    'an input that does not exist': [{ question: { inputs: { x: 'a' } } }, 'has the input x'],
    'a type without a name': [{ question: { types: { Int: '' } } }, 'each type must be given'],
    'one name for two types': [
      { question: { types: { Int: 'number', Float: ['number'] } } },
      'number is given to more than one type',
    ],
  };
  for (const [name, [models, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => setModels(models as never)).toThrow(message);
    });
});
