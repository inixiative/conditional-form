import { describe, expect, test } from 'bun:test';
import { type Condition, createLens } from '@inixiative/json-rules';
import { checkDefinition, FormDefinitionError, type FormQuestion, formFieldMap } from '../src';
import { answered, answerIs, choice, text } from './fixtures';

const problemsOf = (questions: FormQuestion[], options = {}) => {
  try {
    checkDefinition({ id: 'form', questions }, options);
  } catch (error) {
    if (error instanceof FormDefinitionError) return error.issues;
    throw error;
  }
  return [];
};

describe('checkDefinition', () => {
  test('orders a question after the ones that decide it, wherever they are shown', () => {
    const order = checkDefinition({
      id: 'form',
      questions: [text('early', { showWhen: answerIs('late', 'yes') }), text('late')],
    });
    expect(order).toEqual(['late', 'early']);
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

  test('refuses unknown questions and duplicate ids, all at once', () => {
    const issues = problemsOf([text('a'), text('a'), text('b', { showWhen: answerIs('gone', 1) })]);
    expect(issues.map(({ code }) => code)).toEqual(['duplicateId', 'unknownQuestion']);
  });

  const unnamed: Record<string, unknown> = {
    'any answer': { field: 'value', operator: 'equals', value: 'x' },
    'every question but one': { field: 'question.id', operator: 'notEquals', value: 'a' },
    'one question or any value': {
      any: [
        { field: 'question.id', operator: 'equals', value: 'a' },
        { field: 'value', operator: 'equals', value: 'x' },
      ],
    },
  };
  for (const [name, condition] of Object.entries(unnamed))
    test(`refuses a condition on ${name}`, () => {
      const showWhen = { field: 'answers', arrayOperator: 'any', condition } as Condition;
      const [issue] = problemsOf([text('a'), text('b', { showWhen })]);
      expect(issue).toMatchObject({ code: 'invalidCondition', questionId: 'b' });
    });

  const refusedReads: Record<string, unknown> = {
    'the answers a second time inside a row': {
      field: 'answers',
      arrayOperator: 'any',
      condition: {
        all: [
          { field: 'question.id', operator: 'equals', value: 'a' },
          { field: 'value', operator: 'equals', path: '$$.answers.0.value' },
        ],
      },
    },
    'a window of the answers': { ...(answerIs('a', 'x') as object), take: 1 },
    'every answer': { ...(answerIs('a', 'x') as object), arrayOperator: 'all' },
    'a question id read as a number': {
      field: 'answers',
      arrayOperator: 'any',
      condition: { field: 'question.id', operator: 'equals', value: '1', coerceType: 'Int' },
    },
  };
  for (const [name, showWhen] of Object.entries(refusedReads))
    test(`refuses a condition that reads ${name}`, () => {
      const [issue] = problemsOf([text('a'), text('b', { showWhen: showWhen as Condition })]);
      expect(issue).toMatchObject({ code: 'invalidCondition', questionId: 'b' });
    });

  test('refuses to compare a question that is not a date as one', () => {
    const early = answered('a', { dateOperator: 'before', value: '2026-01-01' } as never);
    const [issue] = problemsOf([text('a'), text('b', { showWhen: early })]);
    expect(issue?.message).toContain('compares a, a text question, as a date');
    const date: FormQuestion = { questionId: 'a', kind: 'date', label: 'a' };
    expect(problemsOf([date, text('b', { showWhen: early })])).toEqual([]);
  });

  test('refuses a binding nobody filled', () => {
    const showWhen = answered('a', { operator: 'equals', bind: 'limit' } as never);
    const [issue] = problemsOf([text('a'), text('b', { showWhen })]);
    expect(issue?.message).toContain('leaves limit unfilled');
  });

  test('refuses a question path that the answer would overwrite', () => {
    expect(() => checkDefinition({ id: 'form', questions: [], questionPath: 'value.id' })).toThrow(
      'questionPath starts at value',
    );
  });

  test('refuses one test that compares an answer with the context', () => {
    const overLimit = answered('a', {
      operator: 'greaterThan',
      path: 'tenant:Organization.limit',
    } as never);
    const [issue] = problemsOf([text('a'), text('b', { showWhen: overLimit })]);
    expect(issue?.message).toBe('b: compares an answer with the context in one test');
  });

  test('refuses an answer read by position', () => {
    const showWhen = { field: 'answers.0.value', operator: 'equals', value: 'x' } as Condition;
    expect(problemsOf([text('a'), text('b', { showWhen })])[0]?.code).toBe('invalidCondition');
  });

  test('validates conditions in the lens, bridged to who is acting', () => {
    const lens = {
      parent: createLens({
        maps: {
          form: formFieldMap,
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
              { fieldMap: 'form', model: 'FormAnswers' },
              { fieldMap: 'actor', model: 'User' },
            ],
            cardinality: 'oneToOne',
          },
        ],
        mapName: 'form',
        model: 'FormAnswers',
      }),
      root: {
        relations: {
          'actor:User': { picks: ['role'] },
          answers: { relations: { question: { sources: { id: { label: 'label' } } } } },
        },
      },
    };
    const reads = (field: string) =>
      text('b', { showWhen: { field, operator: 'equals', value: 'x' } as Condition });
    expect(
      problemsOf([text('a', { showWhen: answerIs('b', 'x') }), reads('actor:User.role')], { lens }),
    ).toEqual([]);
    expect(problemsOf([reads('actor:User.salary')], { lens })[0]?.code).toBe('invalidCondition');
  });
});
