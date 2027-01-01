import { describe, expect, test } from 'bun:test';
import {
  type Bridge,
  type Condition,
  createLens,
  type LensFieldMap,
  type LensNarrowing,
  type ModelNarrowing,
  recordWithBridgeData,
  validateNarrowing,
} from '@inixiative/json-rules';
import { type ComposedQuestion, questionsToModel, validateForm } from '../src';
import { answered, choice, answerIs as is, several, text } from './fixtures';

const map: LensFieldMap = {
  models: {
    User: {
      fields: {
        id: { kind: 'scalar', type: 'String', isId: true },
        role: { kind: 'enum', type: 'Role' },
        seats: { kind: 'scalar', type: 'Int' },
        password: { kind: 'scalar', type: 'String' },
        settings: { kind: 'scalar', type: 'Json' },
        teamId: { kind: 'scalar', type: 'String' },
        team: {
          ...{ kind: 'object', type: 'Team', relationName: 'team' },
          ...{ fromFields: ['teamId'], toFields: ['id'] },
        },
      },
    },
    Team: {
      fields: {
        id: { kind: 'scalar', type: 'String', isId: true },
        name: { kind: 'scalar', type: 'String' },
        countries: { kind: 'scalar', type: 'String', isList: true },
        users: { kind: 'object', type: 'User', isList: true, relationName: 'team' },
      },
    },
    Template: {
      fields: {
        id: { kind: 'scalar', type: 'String', isId: true },
        isPro: { kind: 'scalar', type: 'Boolean' },
        teamId: { kind: 'scalar', type: 'String' },
      },
    },
  },
  enums: { Role: ['admin', 'member'] },
};
const supplied = (fieldMap: string, model: string): Bridge => ({
  endpoints: [
    { fieldMap: 'form', model: 'Form' },
    { fieldMap, model },
  ],
  cardinality: 'oneToOne',
});
const formLens = (questions: readonly ComposedQuestion[]): LensNarrowing => {
  const form = questionsToModel(questions);
  return {
    parent: createLens({
      maps: { form: form.map, actor: map, context: map },
      bridges: [...form.bridges, supplied('actor', 'User'), supplied('context', 'Team')],
      mapName: 'form',
      model: 'Form',
    }),
    root: {
      relations: {
        ...form.relations,
        'actor:User': { omits: ['password'], relations: { team: {} } },
        'context:Team': {},
      },
    },
  };
};

const template = choice('templateId', { t1: undefined, t2: undefined }, { model: 'Template' });
const templateIds = { ...template, ...several, key: 'templateIds' };
const why = (conditions: Condition) => text('why', { conditions });
const anyTemplate = (condition: Condition) =>
  answered('context:Template', { arrayOperator: 'any', condition });

describe('validateForm with a lens over the form', () => {
  const accepted: Record<string, ComposedQuestion[]> = {
    'a field of the actor or the context': [
      why({ all: [is('actor:User.role', 'admin'), is('context:Team.name', 'Blue')] }),
    ],
    'a whole record': [why(answered('actor:User', { operator: 'exists' }))],
    'a related row that is loaded': [why(is('actor:User.team.name', 'Blue'))],
    'a path into a Json column': [why(is('actor:User.settings.theme.color', 'red'))],
    'an answer compared with the actor, the context or another answer': [
      ...[text('size'), text('fit.size'), text('country')],
      why({
        all: [
          answered('size', { operator: 'greaterThan', path: 'actor:User.seats' }),
          answered('country', { operator: 'in', path: 'context:Team.countries' }),
          answered('size', { operator: 'equals', path: 'fit.size' }),
        ],
      }),
    ],
    'dates, lists and bindings': [
      ...[text('day', { type: 'DateTime' }), text('days', { type: 'DateTime[]' })],
      text('players', { type: 'String[]' }),
      why({
        any: [
          answered('day', { dateOperator: 'after', value: { ago: { days: 3 } } }),
          answered('days', { arrayOperator: 'atLeast', count: 2, condition: true }),
          answered('players[0]', { operator: 'exists' }),
          answered('actor:User.role', { operator: 'in', bind: 'roles' }),
        ],
      }),
    ],
    'the row of one answer': [template, why(is('context:Template.isPro', true))],
    'the row of one answer, compared with the actor': [
      template,
      why(answered('context:Template.teamId', { operator: 'equals', path: 'actor:User.teamId' })),
    ],
    'the rows of several answers': [
      templateIds,
      why(anyTemplate(answered('teamId', { operator: 'equals', path: 'actor:User.teamId' }))),
    ],
    'an answer that this form does not ask for': [
      text('fit.size'),
      why({
        all: [
          is('elsewhere.size', 'x'),
          is('fit.color', 'x'),
          answered('colors', { arrayOperator: 'any', condition: is('$', 'x') }),
        ],
      }),
    ],
    'the row of an answer inside an object': [
      { ...template, key: 'fit.templateId' },
      why(is('context:Template.isPro', true)),
    ],
    'an answer that is an option': [
      ...[choice('size', { s: undefined }), choice('sizes', { s: undefined }, several)],
      why({
        all: [
          is('size', 's'),
          answered('sizes', { operator: 'contains', value: 's' }),
          answered('sizes', { arrayOperator: 'any', condition: is('$', 's') }),
        ],
      }),
    ],
    'a number with options, and one between them': [
      text('size', {
        type: 'Int',
        input: 'select',
        options: [{ value: 5, label: '5', conditions: true }],
      }),
      why({ all: [is('size', 5), answered('size', { operator: 'greaterThan', value: 3 })] }),
    ],
    'answers that share an object': [
      ...['fit.top.size', 'fit.low.size', 'fit.low.color', 'fit.rounds'].map((key) => text(key)),
      why({
        all: ['fit.top.size', 'fit.low.size', 'fit.low.color', 'fit.rounds'].map((key) =>
          is(key, 'x'),
        ),
      }),
    ],
    'the start of a range': [
      text('days', { type: 'DateTime[]' }),
      why(answered('days[0]', { dateOperator: 'after', value: '2027-01-01' })),
    ],
  };
  for (const [name, questions] of Object.entries(accepted))
    test(`accepts ${name}`, () => validateForm(questions, formLens));

  const refused: Record<string, [ComposedQuestion[], string]> = {
    'a misspelled field': [
      [template, why(is('context:Template.isPor', true))],
      'why has a condition that cannot work. context:Template.isPor:',
    ],
    'a misspelled field of a row in a list': [
      [templateIds, why(anyTemplate(is('isPor', true)))],
      'why has a condition that cannot work. isPor:',
    ],
    'a field of a list of rows when no question has the model': [
      [text('templateId'), why(is('context:Template.isPro', true))],
      'context:Template.isPro',
    ],
    'a list of rows when no question has the model': [
      [why(anyTemplate(is('isPro', true)))],
      'context:Template',
    ],
    'one row that is read as a list': [
      [template, why(is('context:Template[0].isPro', true))],
      'context:Template[0].isPro',
    ],
    'a dot in place of the colon': [[why(is('context.Team.name', 'x'))], 'context.Team.name'],
    'an answer of another type': [
      [text('rounds', { type: 'Int' }), why(is('rounds', 'five'))],
      "'five' does not fit",
    ],
    'an answer of another type inside an object': [
      [text('fit.rounds', { type: 'Int' }), why(is('fit.rounds', 'five'))],
      "'five' does not fit",
    ],
    'an answer that is no option': [
      [choice('size', { s: undefined }), why(is('size', 'xl'))],
      "'xl' is not in",
    ],
    'an answer that is no option of several': [
      [
        choice('sizes', { s: undefined }, several),
        why(answered('sizes', { operator: 'contains', value: 'xl' })),
      ],
      "'xl' is not in",
    ],
    'one record that is read as a list': [
      [why(answered('actor:User', { arrayOperator: 'any', condition: is('role', 'admin') }))],
      "arrayOperator 'any' needs a list",
    ],
    'a misspelled model': [[why(is('context:Templat.isPro', true))], 'context:Templat.isPro'],
    'a misspelled source': [[why(is('contxt:Team.name', 'x'))], 'contxt:Team.name'],
    'a misspelled name that an answer is compared with': [
      [text('size'), why(answered('size', { operator: 'equals', path: 'actor:User.seat' }))],
      'actor:User.seat',
    ],
    'a misspelled field of a related row': [
      [why(is('actor:User.team.nam', 'x'))],
      'actor:User.team.nam',
    ],
    'one deep in a condition': [
      [why({ if: is('actor:User.seats', 5), then: { any: [is('actor:User.rol', 'x')] } })],
      'actor:User.rol',
    ],
    'one in an option': [
      [choice('a', { x: is('actor:User.rol', 'x') })],
      'a has a condition that cannot work. actor:User.rol',
    ],
    'one in a requirement': [
      [text('a', { required: is('actor:User.rol', 'x') })],
      'a has a condition',
    ],
    'one in when to ask again': [
      [text('a', { default: 'x', reask: is('actor:User.rol', 'x') })],
      'a has a condition that cannot work. actor:User.rol',
    ],
    'a relation that is not loaded': [[why(is('context:Team.users', 'x'))], 'context:Team.users'],
    'a field kept out of conditions': [[why(is('actor:User.password', 'x'))], 'password'],
    'a value that does not exist': [[why(is('actor:User.role', 'owner'))], "'owner' is not in"],
    'a value of another type': [[why(is('actor:User.seats', 'five'))], "'five' does not fit"],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => validateForm(questions, formLens)).toThrow(message);
      validateForm(questions);
    });
});

test('refuses a mistake in the lens', () => {
  const validateWith = (relations: Record<string, ModelNarrowing>) => () =>
    validateForm([why(true)], (questions) => ({
      ...formLens(questions),
      root: { relations },
    }));
  expect(validateWith({ 'actor:Usr': {} })).toThrow('actor:Usr');
  expect(validateWith({ 'actor:User': { omits: ['pasword'] } })).toThrow('pasword');
  expect(validateWith({ 'actor:User': { relations: { taem: {} } } })).toThrow('taem');
});

test('refuses a model that the context does not have, though no condition reads it', () => {
  const misspelled = { ...template, model: 'Templat' };
  expect(() => validateForm([misspelled], formLens)).toThrow("'context:Templat' not found");
});

test('checks the form before it makes the lens', () => {
  const twins = [template, { ...template, key: 'otherId' }];
  expect(() => validateForm(twins, formLens)).toThrow('both have the model Template');
});

test('hides a field of the rows on every form, with or without the question', () => {
  const withoutTeam = (questions: readonly ComposedQuestion[]): LensNarrowing => ({
    ...formLens(questions),
    mapDefaults: { context: { models: { Template: { omits: ['teamId'] } } } },
  });
  validateForm([template, why(is('context:Template.isPro', true))], withoutTeam);
  validateForm([why(true)], withoutTeam);
  expect(() =>
    validateForm([template, why(is('context:Template.teamId', 'x'))], withoutTeam),
  ).toThrow('context:Template.teamId');
});

describe('questionsToModel', () => {
  test('joins the rows of an answer, and one of several reads a list', () => {
    const nested = { ...template, key: 'configuration.venueId', model: 'Team' };
    const questions = [templateIds, nested];
    const form = questionsToModel(questions);
    const lens = createLens({
      maps: { form: form.map, context: map },
      bridges: form.bridges,
      mapName: 'form',
      model: 'Form',
    });
    const rows = {
      'context:Template': [{ id: 't1' }, { id: 't2' }, { id: 't3' }],
      'context:Team': [{ id: 't1' }, { id: 't2' }],
    };
    const answers = { templateIds: ['t3', 't1'], configuration: { venueId: 't2' } };
    expect(recordWithBridgeData(lens, 'form:Form', answers, rows)).toEqual({
      ...answers,
      'context:Template': [{ id: 't3' }, { id: 't1' }],
      'context:Team': { id: 't2' },
    });
    expect(validateNarrowing({ parent: lens, root: { relations: form.relations } }).errors).toEqual(
      [],
    );
  });
});
