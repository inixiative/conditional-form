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
  { ...department, options: ['sales'] },
  { ...team, options: [audit, payroll], requiredWhen: true },
]);

describe('composeForm', () => {
  test('reads rows that use its own names, in order of position', () => {
    const options = [
      { ...payroll, position: 2 },
      { ...audit, position: 1 },
    ];
    const form = {
      formQuestions: [
        { position: 2, requiredWhen: true, question: { ...team, options } },
        { position: 1, presetValue: 'sales', question: { ...department, options: [] } },
      ],
    };
    expect(composeForm(form)).toEqual(expected);
  });

  test('reads options kept in a list on the question, under other names', () => {
    setModels({
      form: { columns: { formQuestions: 'fields' } },
      formQuestion: { columns: { position: 'sortOrder', presetValue: 'fixed' } },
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
        { sortOrder: 2, requiredWhen: true, question: { ...rest, prompt, settings: { choices } } },
        { sortOrder: 1, fixed: 'sales', question: { ...department, prompt: 'Department' } },
      ],
    };
    expect(composeForm(form)).toEqual(expected);
  });

  test('reads a question whose type, input and options are on a row it is related to', () => {
    setModels({
      formQuestion: { columns: { question: 'link.question', requiredWhen: 'isRequired' } },
      question: {
        columns: {
          key: 'definition.name',
          type: 'definition.kind',
          input: 'definition.kind',
          options: 'definition.options',
        },
        types: { picklist: 'String' },
        inputs: { picklist: 'select' },
      },
    });
    const definition = (name: string, options: object[] | null) => ({
      name,
      kind: 'picklist',
      options,
    });
    const form = {
      formQuestions: [
        {
          isRequired: false,
          presetValue: 'sales',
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

  test('reads options that are plain text', () => {
    const question = { ...team, options: ['Audit', 'Payroll'] };
    expect(composeForm({ formQuestions: [{ question }] })).toEqual(
      composeFreeForm([{ ...team, options: ['Audit', 'Payroll'] }]),
    );
  });

  test('adds what the form says, and leaves the rows as they were', () => {
    const question = { ...team, description: 'Yours', conditions: is('stage', 'final') };
    const form = {
      formQuestions: [{ question, description: 'Here', conditions: is('department', 'sales') }],
    };
    const before = structuredClone(form);
    expect(composeForm(form)).toMatchObject([
      {
        description: 'Here',
        conditions: { all: [is('stage', 'final'), is('department', 'sales')] },
      },
    ]);
    expect(form).toEqual(before);
  });

  test('takes empty columns as absent, and puts rows without a position last', () => {
    const empty = { description: null, conditions: null };
    const ask = (key: string, position: number | null) => ({
      ...empty,
      position,
      requiredWhen: null,
      presetValue: null,
      question: { ...team, ...empty, key, options: null, internalNote: 'secret' },
    });
    const form = { formQuestions: [ask('c', null), ask('b', 1), ask('a', 0)] };
    expect(composeForm(form)).toEqual(
      composeFreeForm(['a', 'b', 'c'].map((key) => ({ ...team, key }))),
    );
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
    'a preset for a list of answers': [
      { formQuestions: [{ presetValue: 'a', question: { ...team, type: 'String[]' } }] },
      'the preset value of team must be one text or number',
    ],
    'a preset that is neither text nor a number': [
      { formQuestions: [{ presetValue: true, question: team }] },
      'the preset value of team',
    ],
    'the same question twice': [{ formQuestions: [row, row] }, 'team is asked twice'],
  };
  for (const [name, [form, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => composeForm(form)).toThrow(message);
    });
});

describe('conditionalForm.models', () => {
  const refused: Record<string, [unknown, string]> = {
    'something else': [[], 'must be an object'],
    'a model it does not know': [{ formOption: {} }, 'has no formOption'],
    'a column it does not know': [{ option: { columns: { lable: 'name' } } }, 'no column lable'],
    'a column without a name': [{ option: { columns: { label: '' } } }, 'must name a column'],
    'a setting it does not know': [{ form: { colums: {} } }, 'no setting for colums'],
    'types on another model': [{ option: { types: {} } }, 'no setting for types'],
    'a type that does not exist': [{ question: { types: { a: 'Text' } } }, 'a has the type Text'],
    'an input that does not exist': [{ question: { inputs: { a: 'x' } } }, 'a has the input x'],
  };
  for (const [name, [models, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => setModels(models as never)).toThrow(message);
    });
});
