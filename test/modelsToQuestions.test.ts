import { describe, expect, test } from 'bun:test';
import type { Condition, LensFieldMap } from '@inixiative/json-rules';
import {
  buildForm,
  checkDefinition,
  displayForm,
  type FormConfig,
  type JunctionAxis,
  type ModelRows,
  modelsToQuestions,
  pickOf,
} from '../src';
import { answerIs, text } from './fixtures';

type Fields = LensFieldMap['models'][string]['fields'];
const id = { kind: 'scalar', type: 'String', isId: true } as const;
const string = { kind: 'scalar', type: 'String' } as const;
const to = (type: string, ...columns: string[]): Fields[string] => ({
  kind: 'object',
  type,
  relationName: type,
  fromFields: columns,
  toFields: columns.length > 1 ? columns : ['id'],
});
const listOf = (type: string): Fields[string] => ({ ...to(type), isList: true, toFields: [] });

const resource: Fields = {
  resourceModel: string,
  resourceId: string,
  template: to('Template', 'resourceTemplateId'),
  category: to('Category', 'resourceCategoryId'),
  level: to('Level', 'resourceLevelId'),
};
const model = (fields: Fields = {}) => ({ fields: { id, ...fields } });
const app: LensFieldMap = {
  enums: {},
  models: {
    Level: model(),
    Category: model(),
    Team: model(),
    Template: model({
      category: to('Category', 'categoryId'),
      levels: listOf('Level'),
      home: to('Team', 'homeId'),
    }),
    Question: model(),
    Option: model({ question: to('Question', 'questionId') }),
    FormQuestion: model({ question: to('Question', 'questionId') }),
    FormOption: model({ option: to('Option', 'optionId') }),
    ResourceQuestion: model({ question: to('Question', 'questionId'), ...resource }),
    ResourceOption: model({ option: to('Option', 'optionId'), ...resource }),
  },
};
const falsePolymorphic: JunctionAxis = {
  field: 'resourceModel',
  fkMap: {
    Template: ['resourceTemplateId'],
    Category: ['resourceCategoryId'],
    Level: ['resourceLevelId'],
  },
};
const forTemplate = (templateId: string) => ({
  resourceModel: 'Template',
  resourceTemplateId: templateId,
});

const isPremier: Condition = {
  field: 'owner:Store.tier',
  operator: 'equals',
  value: 'premier',
};

const asks = (key: string, name: string) =>
  ({ key, type: 'String', input: 'select', label: name, model: `app:${name}` }) as const;

const config: FormConfig = {
  fieldMapSet: { maps: { app } },
  models: [
    asks('levelId', 'Level'),
    asks('categoryId', 'Category'),
    { ...asks('templateId', 'Template'), dependsOn: ['category', 'levels'] },
  ],
  questions: {
    model: 'app:Question',
    formJunction: 'app:FormQuestion',
    junction: { model: 'app:ResourceQuestion', axes: [falsePolymorphic] },
  },
  options: {
    model: 'app:Option',
    formJunction: 'app:FormOption',
    junction: { model: 'app:ResourceOption', axes: [falsePolymorphic] },
  },
};

const row = (each: string, rest = {}) => ({ id: each, name: each, ...rest });
const casual = row('casual');
const regional = row('regional', { conditions: isPremier });
const asked = (each: string, rest = {}) => ({
  id: each,
  key: each,
  type: 'String',
  input: 'text',
  label: each,
  description: null,
  requiredWhen: null,
  conditions: null,
  isAlwaysShown: false,
  ...rest,
});
const rounds = (value: number, rest = {}) => ({
  id: `r${value}`,
  questionId: 'rounds',
  value,
  label: `${value} rounds`,
  isAlwaysShown: true,
  ...rest,
});
const data: ModelRows = {
  'app:Level': [casual, regional],
  'app:Category': [row('league'), row('tournament')],
  'app:Template': [
    row('weekly', { categoryId: 'league', levels: [casual] }),
    row('monthly', { categoryId: 'league', levels: [casual] }),
    row('swiss', { categoryId: 'tournament', levels: [casual, regional] }),
    row('knockout', { categoryId: 'tournament', levels: [regional] }),
  ],
  'app:Question': [
    asked('prize', { conditions: answerIs('levelId', 'regional') }),
    asked('rounds', { input: 'radio' }),
    asked('notes'),
    asked('contact'),
    asked('draft', { input: 'radio' }),
  ],
  'app:Option': [
    rounds(3, { isAlwaysShown: false }),
    rounds(5),
    rounds(7, { conditions: isPremier }),
    rounds(9, { isAlwaysShown: false }),
  ],
  'app:FormQuestion': [
    { questionId: 'contact', requiredWhen: true, description: 'Who should we call?' },
    { questionId: 'notes', conditions: answerIs('categoryId', 'league') },
  ],
  'app:FormOption': [{ optionId: 'r9' }],
  'app:ResourceQuestion': [
    { questionId: 'rounds', ...forTemplate('swiss') },
    { questionId: 'rounds', ...forTemplate('knockout') },
    { questionId: 'prize', resourceModel: 'Category', resourceCategoryId: 'tournament' },
  ],
  'app:ResourceOption': [{ optionId: 'r3', ...forTemplate('swiss') }],
};

const shows = (tier: string, draft: Record<string, unknown>, rows = data, using = config) => {
  const { questions } = modelsToQuestions({ config: using, data: rows });
  checkDefinition({ id: 'event', questions });
  const context = { 'owner:Store': { tier } };
  const form = buildForm({ definition: { id: 'event', questions }, context });
  return displayForm({ form, draft })
    .questions.filter(({ shown }) => shown)
    .map(({ key, options }) => (options ? `${key}: ${options.map(pickOf).join(' ')}` : key));
};

describe('modelsToQuestions', () => {
  const levels = 'levelId: casual regional';
  const categories = 'categoryId: league tournament';
  const swiss = { levelId: 'regional', categoryId: 'tournament', templateId: 'swiss' };

  test('offers the rows whose every relation is picked, and what is attached to them', () => {
    expect(shows('premier', swiss)).toEqual([
      levels,
      categories,
      'templateId: swiss knockout',
      'contact',
      'prize',
      'rounds: r3 r5 r7 r9',
    ]);
  });

  test('brings an option only where it is attached', () => {
    expect(shows('premier', { ...swiss, templateId: 'knockout' })).toContain('rounds: r5 r7 r9');
  });

  test('applies the conditions of a model, an option and a form question', () => {
    expect(shows('basic', swiss)).toEqual([categories, 'contact', 'rounds: r3 r5 r9']);
    expect(shows('premier', { levelId: 'casual', categoryId: 'league' })).toEqual([
      levels,
      categories,
      'templateId: weekly monthly',
      'contact',
      'notes',
    ]);
  });

  test('puts form questions first, described and required as that form says', () => {
    const { questions } = modelsToQuestions({ config, data });
    expect(questions.map(({ key }) => key).slice(3)).toEqual([
      'contact',
      'notes',
      'prize',
      'rounds',
      'draft',
    ]);
    expect(questions[3]).toEqual({
      key: 'contact',
      type: 'String',
      input: 'text',
      label: 'contact',
      description: 'Who should we call?',
      requiredWhen: true,
    });
  });

  test('answers with the id of an option, and carries what it stands for', () => {
    const rounds = modelsToQuestions({ config, data }).questions.find(
      ({ key }) => key === 'rounds',
    );
    expect(rounds?.options?.[1]).toEqual({ id: 'r5', value: 5, label: '5 rounds' });
  });

  test('joins ids kept as numbers in one table and as text in another', () => {
    const asksCategories = {
      ...asks('categoryIds', 'Category'),
      type: 'Int[]',
      input: 'checkboxes',
    } as const;
    const using: FormConfig = {
      fieldMapSet: config.fieldMapSet,
      models: [asksCategories],
      questions: {
        model: 'app:Question',
        formJunction: 'app:FormQuestion',
        junction: {
          model: 'app:ResourceQuestion',
          axes: [{ field: 'resourceModel', id: 'resourceId' }],
        },
      },
    };
    const rows = {
      'app:Category': [
        { id: 1, name: 'League' },
        { id: 2, name: 'Tournament' },
      ],
      'app:Question': [
        { ...asked('prize'), id: 7 },
        { ...asked('notes'), id: 8 },
      ],
      'app:FormQuestion': [{ questionId: '8' }],
      'app:ResourceQuestion': [{ questionId: '7', resourceModel: 'Category', resourceId: '2' }],
    };
    expect(shows('any', { categoryIds: [1] }, rows, using)).toEqual(['categoryIds: 1 2', 'notes']);
    expect(shows('any', { categoryIds: [2] }, rows, using)).toContain('prize');
  });

  test('works from form questions alone, beside questions written by hand', () => {
    const { questions } = modelsToQuestions({
      config: {
        fieldMapSet: config.fieldMapSet,
        models: [],
        questions: { model: 'app:Question', formJunction: 'app:FormQuestion' },
      },
      data: { ...data, 'app:FormQuestion': [{ questionId: 'contact' }] },
    });
    const definition = { id: 'signup', questions: [...questions, text('mine')] };
    const { questions: built } = buildForm({ definition, context: {} });
    expect(built.map(({ key }) => key)).toEqual(['contact', 'mine']);
  });

  test('says which rows no answer can bring in', () => {
    const rows = { ...data, 'app:Template': data['app:Template']?.slice(0, 2) ?? [] };
    expect(modelsToQuestions({ config, data: rows }).unreachable).toEqual([
      { model: 'app:Question', id: 'rounds', reason: 'what it is attached to is not in the form' },
      { model: 'app:Question', id: 'draft', reason: 'it is attached to nothing' },
      { model: 'app:Option', id: 'r3', reason: 'what it is attached to is not in the form' },
    ]);
  });

  const league = { categoryId: 'league' };
  const both = { categoryId: 'league', levelId: 'casual' };
  const shapes: Record<string, [JunctionAxis[], object, Record<string, unknown>, boolean][]> = {
    polymorphic: [
      [
        [{ field: 'resourceModel', id: 'resourceId' }],
        { resourceModel: 'Category', resourceId: 'league' },
        league,
        true,
      ],
    ],
    'a plain junction': [
      [[{ relation: 'category' }], { resourceCategoryId: 'league' }, league, true],
    ],
    'a plain junction with two axes, all of which must be picked': [
      [
        [{ relation: 'category' }, { relation: 'level' }],
        { resourceCategoryId: 'league', resourceLevelId: 'casual' },
        league,
        false,
      ],
      [
        [{ relation: 'category' }, { relation: 'level' }],
        { resourceCategoryId: 'league', resourceLevelId: 'casual' },
        both,
        true,
      ],
      [
        [{ relation: 'category' }, { relation: 'level' }],
        { resourceCategoryId: 'league', resourceLevelId: null },
        league,
        true,
      ],
    ],
  };
  for (const [name, cases] of Object.entries(shapes))
    test(`reads ${name}`, () => {
      for (const [axes, link, draft, isShown] of cases) {
        const junction = { model: 'app:ResourceQuestion', axes };
        const using = { ...config, questions: { model: 'app:Question', junction } };
        const rows = { ...data, 'app:ResourceQuestion': [{ questionId: 'notes', ...link }] };
        expect(shows('premier', draft, rows, using).includes('notes')).toBe(isShown);
      }
    });

  test('reads a question that takes several rows', () => {
    const several = { ...asks('categoryIds', 'Category'), type: 'String[]', input: 'checkboxes' };
    const using = {
      ...config,
      models: [several as FormConfig['models'][number], asks('templateId', 'Template')],
    };
    const rows = {
      ...data,
      'app:ResourceQuestion': [data['app:ResourceQuestion']?.[2] ?? {}],
      'app:ResourceOption': [],
      'app:Question': [asked('prize')],
      'app:Option': [],
      'app:FormQuestion': [],
      'app:FormOption': [],
    };
    expect(shows('premier', { categoryIds: ['league', 'tournament'] }, rows, using)).toContain(
      'prize',
    );
    expect(shows('premier', { categoryIds: ['league'] }, rows, using)).not.toContain('prize');
  });

  test('follows a bridge to another map', () => {
    const crm = { enums: {}, models: { Region: model({ code: string }) } };
    const using: FormConfig = {
      fieldMapSet: {
        maps: { app, crm },
        bridges: [
          {
            endpoints: [
              { fieldMap: 'crm', model: 'Region', on: 'code' },
              { fieldMap: 'app', model: 'Category', on: 'regionCode' },
            ],
            cardinality: 'oneToMany',
          },
        ],
      },
      models: [
        { ...asks('regionId', 'Region'), model: 'crm:Region' },
        { ...asks('categoryId', 'Category'), dependsOn: ['crm:Region'] },
      ],
    };
    const rows = {
      'crm:Region': [row('1', { code: 'east' }), row('2', { code: 'west' })],
      'app:Category': [
        row('a', { regionCode: 'east' }),
        row('b', { regionCode: 'east' }),
        row('c', { regionCode: 'west' }),
      ],
    };
    expect(shows('any', { regionId: '1' }, rows, using)).toContain('categoryId: a b');
  });

  const home = asks('homeTeamId', 'Team');
  const away = asks('awayTeamId', 'Team');
  const teams = { ...data, 'app:Team': [row('red'), row('blue')] };
  const byHome = (dependsOn: FormConfig['models'][number]['dependsOn']): FormConfig => ({
    fieldMapSet: config.fieldMapSet,
    models: [home, away, { ...asks('templateId', 'Template'), dependsOn }],
  });
  const homed = {
    ...teams,
    'app:Template': [row('a', { homeId: 'red' }), row('b', { homeId: 'red' })],
  };

  test('reads the question you name when two ask for one model', () => {
    const using = byHome([{ relation: 'home', key: 'awayTeamId' }]);
    expect(shows('any', { awayTeamId: 'red' }, homed, using)).toContain('templateId: a b');
    expect(shows('any', { homeTeamId: 'red' }, homed, using)).toHaveLength(2);
  });

  test('needs any one relation inside an any', () => {
    const using = byHome([
      {
        any: [
          { relation: 'home', key: 'homeTeamId' },
          { relation: 'home', key: 'awayTeamId' },
        ],
      },
    ]);
    expect(shows('any', { awayTeamId: 'red' }, homed, using)).toContain('templateId: a b');
    expect(shows('any', { awayTeamId: 'blue' }, homed, using)).toHaveLength(2);
  });

  const broken: Record<string, [FormConfig, ModelRows, string]> = {
    'a model two questions ask for': [
      byHome(['home']),
      homed,
      'homeTeamId and awayTeamId both ask for app:Team',
    ],
    'a relation to what no question asks for': [
      { ...config, models: [{ ...asks('templateId', 'Template'), dependsOn: ['category'] }] },
      data,
      'no question asks for app:Category',
    ],
    'a row loaded without its foreign key': [
      config,
      { ...data, 'app:Template': [row('a', { levels: [] })] },
      'a row of app:Template was loaded without categoryId',
    ],
    'a row loaded without its relation': [
      config,
      { ...data, 'app:Template': [row('a', { categoryId: 'league' })] },
      'a row of app:Template was loaded without levels',
    ],
    'a junction row that points at nothing': [
      config,
      {
        ...data,
        'app:ResourceQuestion': [
          { questionId: 'notes', resourceModel: 'Template', resourceTemplateId: null },
        ],
      },
      'names app:Template without its id',
    ],
    'a junction row that uses no axis': [
      config,
      { ...data, 'app:ResourceQuestion': [{ questionId: 'notes', resourceModel: null }] },
      'points at nothing',
    ],
    'a junction row of a model its axis leaves out': [
      config,
      { ...data, 'app:ResourceQuestion': [{ questionId: 'notes', resourceModel: 'Team' }] },
      'the axis resourceModel has no columns for Team',
    ],
    'a model without its rows': [
      config,
      { ...data, 'app:Level': undefined as never },
      'has no app:Level',
    ],
    'a model the maps do not have': [
      { ...config, models: [asks('x', 'Nope')] },
      data,
      'app:Nope is not a model of the field maps',
    ],
    'a question put on the form twice': [
      config,
      { ...data, 'app:FormQuestion': [{ questionId: 'notes' }, { questionId: 'notes' }] },
      'puts app:Question notes on the form twice',
    ],
  };
  for (const [name, [using, rows, message]] of Object.entries(broken))
    test(`refuses ${name}`, () => {
      expect(() => modelsToQuestions({ config: using, data: rows })).toThrow(message);
    });
});
