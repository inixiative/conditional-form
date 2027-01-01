import { describe, expect, test } from 'bun:test';
import type { Condition, LensFieldMap } from '@inixiative/json-rules';
import {
  type ComposedQuestion,
  composeFreeForm,
  type ReadableModels,
  serveForm,
  validateForm,
} from '../src';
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
const readable: ReadableModels = {
  maps: { actor: map, context: map },
  relations: {
    'actor:User': { omits: ['password'], relations: { team: {} } },
    'context:Team': {},
    'context:Template': {},
  },
};

const template = choice('templateId', { t1: undefined, t2: undefined }, { model: 'Template' });
const templateIds = { ...template, ...several, key: 'templateIds' };
const why = (conditions: Condition) => text('why', { conditions });
const anyTemplate = (condition: Condition) =>
  answered('context:Template', { arrayOperator: 'any', condition });

describe('validateForm with the models that conditions can read', () => {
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
      ...[text('day'), text('days'), text('players')],
      why({
        any: [
          answered('day', { dateOperator: 'after', value: { ago: { days: 3 } } }),
          answered('days', { arrayOperator: 'atLeast', count: 2 }),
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
    'a list of rows that no question has as its options': [why(anyTemplate(is('isPro', true)))],
    'an answer that this form does not ask for': [why(is('elsewhere.size', 'x'))],
  };
  for (const [name, questions] of Object.entries(accepted))
    test(`accepts ${name}`, () => validateForm(questions, readable));

  const refused: Record<string, [ComposedQuestion[], string]> = {
    'a misspelled field': [
      [template, why(is('context:Template.isPor', true))],
      'why reads context:Template.isPor',
    ],
    'a misspelled field of a row in a list': [
      [templateIds, why(anyTemplate(is('isPor', true)))],
      'why reads isPor',
    ],
    'a misspelled model': [[why(is('context:Templat.isPro', true))], 'context:Templat.isPro'],
    'a misspelled source': [[why(is('contxt:Team.name', 'x'))], 'contxt:Team.name'],
    'a misspelled name that an answer is compared with': [
      [text('size'), why(answered('size', { operator: 'equals', path: 'actor:User.seat' }))],
      'why reads actor:User.seat',
    ],
    'a misspelled field of a related row': [
      [why(is('actor:User.team.nam', 'x'))],
      'actor:User.team.nam',
    ],
    'one deep in a condition': [
      [why({ if: is('actor:User.seats', 5), then: { any: [is('actor:User.rol', 'x')] } })],
      'actor:User.rol',
    ],
    'one in an option': [[choice('a', { x: is('actor:User.rol', 'x') })], 'a reads actor:User.rol'],
    'one in a requirement': [[text('a', { required: is('actor:User.rol', 'x') })], 'a reads'],
    'one in when to ask again': [
      [text('a', { default: 'x', reask: is('actor:User.rol', 'x') })],
      'a reads actor:User.rol',
    ],
    'a relation that is not loaded': [[why(is('context:Team.users', 'x'))], 'context:Team.users'],
    'a field kept out of conditions': [[why(is('actor:User.password', 'x'))], 'password'],
    'a value that does not exist': [[why(is('actor:User.role', 'owner'))], "'owner' is not in"],
    'a value of another type': [[why(is('actor:User.seats', 'five'))], "'five' does not fit"],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => validateForm(questions, readable)).toThrow(message);
      validateForm(questions);
    });
});

test('refuses a mistake in what conditions can read', () => {
  const validateWith = (relations: ReadableModels['relations']) => () =>
    validateForm([why(true)], { ...readable, relations });
  expect(validateWith({ 'actor:Usr': {} })).toThrow('actor:Usr');
  expect(validateWith({ 'actor:User': { omits: ['pasword'] } })).toThrow('pasword');
  expect(validateWith({ 'actor:User': { relations: { taem: {} } } })).toThrow('taem');
});

describe('serveForm', () => {
  const questions = composeFreeForm([
    { key: 'templateId', type: 'String', input: 'select', label: 'Template', options: ['t1'] },
    {
      ...{ key: 'why', type: 'String', input: 'text', label: 'Why' },
      conditions: is('context:Template.isPro', true),
    },
  ]);
  const rows = [{ id: 't1', isPro: true }];

  test('refuses to read a field of a list of rows when no question has the model', () => {
    expect(() => serveForm({ questions, context: { Template: rows } })).toThrow(
      'why reads context:Template.isPro, and context:Template is a list of rows; put the model Template on the question',
    );
  });

  test('reads one record, and a list when a question has the model', () => {
    const [first, second] = questions as [ComposedQuestion, ComposedQuestion];
    const keysOf = (...given: Parameters<typeof serveForm>) =>
      serveForm(...given).questions.map(({ key }) => key);
    expect(keysOf({ questions, context: { Template: { isPro: true } } })).toContain('why');
    expect(
      keysOf({
        questions: [{ ...first, model: 'Template' }, second],
        context: { Template: rows },
      }),
    ).toContain('why');
  });
});
