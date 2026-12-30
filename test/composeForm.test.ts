import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { composeForm, type FormQuestion, type Question } from '../src';

const is = (field: string, value: string | boolean): Condition => ({
  field,
  operator: 'equals',
  value,
});

const rounds: Question = {
  key: 'configuration.rounds',
  type: 'String',
  input: 'select',
  label: 'Rounds',
  description: 'How many rounds to play',
  showWhen: is('categoryId', 'tournament'),
  options: [
    { id: 'three', value: 3, label: '3 rounds' },
    { id: 'five', value: 5, label: '5 rounds', showWhen: is('levelId', 'regional') },
  ],
};
const notes = { key: 'notes', type: 'String', input: 'textarea', label: 'Notes' } as const;

const compose = (...questions: FormQuestion[]) => composeForm({ id: 'event', questions });

/** What `notes` composes to with nothing more said about it. */
const plainNotes = { ...notes, showWhen: true, requiredWhen: false };

describe('composeForm', () => {
  test('asks the questions in the order of the form, with all their options', () => {
    const [first, second] = compose({ question: notes }, { question: rounds });
    expect(first).toEqual(plainNotes);
    expect(second).toMatchObject({ showWhen: rounds.showWhen, requiredWhen: false });
    expect(second?.options?.map(({ showWhen }) => showWhen)).toEqual([
      true,
      is('levelId', 'regional'),
    ]);
  });

  test('offers only the options the form selects, in its order', () => {
    const [three, five] = rounds.options as [never, never];
    const [question] = compose({
      question: rounds,
      options: [{ option: five }, { option: three }],
    });
    expect(question?.options?.map(({ id }) => id)).toEqual(['five', 'three']);
  });

  test('takes options a question does not have itself', () => {
    const option = { value: 'loud', label: 'Loud' };
    const [question] = compose({ question: notes, options: [{ option }] });
    expect(question?.options).toEqual([{ ...option, showWhen: true }]);
  });

  test('adds what the form says, and leaves the question as it was', () => {
    const before = structuredClone(rounds);
    const five = rounds.options?.[1] as never;
    const [question] = compose({
      question: rounds,
      description: 'Five at most',
      requiredWhen: true,
      showWhen: is('stage', 'final'),
      options: [{ option: five, showWhen: is('paid', true) }],
    });
    expect(question).toMatchObject({
      description: 'Five at most',
      requiredWhen: true,
      showWhen: { all: [is('categoryId', 'tournament'), is('stage', 'final')] },
      options: [{ id: 'five', showWhen: { all: [is('levelId', 'regional'), is('paid', true)] } }],
    });
    expect(rounds).toEqual(before);
  });

  test('takes stored rows: empty columns are absent, and other columns stay behind', () => {
    const option = { id: 'a', value: null, label: 'A', description: null, showWhen: null, cost: 9 };
    const row = {
      id: 'form-question-1',
      position: 1,
      description: null,
      showWhen: null,
      requiredWhen: null,
      options: [],
      question: { ...notes, id: 'q1', description: null, showWhen: null, internalNote: 'secret' },
    };
    expect(compose({ ...row, question: { ...row.question, options: [] } })).toEqual([plainNotes]);
    expect(compose({ ...row, question: { ...row.question, options: [option] } })).toEqual([
      { ...plainNotes, options: [{ id: 'a', label: 'A', showWhen: true }] },
    ]);
  });

  test('keeps a condition that is false: never shown', () => {
    const [question] = compose({ question: { ...notes, showWhen: false }, requiredWhen: false });
    expect(question).toEqual({ ...plainNotes, showWhen: false });
  });

  const refused: Record<string, [string[], string]> = {
    'the same question twice': [['notes', 'notes'], 'notes is asked twice'],
    'an answer inside another': [['rules.max', 'rules'], "rules.max is inside another question's"],
    'a key that names the context': [['actor:User'], 'actor:User is not a key'],
    'a key that is a list position': [['players.0'], 'players.0 is not a key'],
    'a key that every object has': [['a.constructor'], 'a.constructor is not a key'],
  };
  for (const [name, [keys, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => compose(...keys.map((key) => ({ question: { ...notes, key } })))).toThrow(
        message,
      );
    });
});
