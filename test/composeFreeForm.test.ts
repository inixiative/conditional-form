import { describe, expect, test } from 'bun:test';
import { composeFreeForm, type Question, type ValueType } from '../src';

const notes = { key: 'notes', type: 'String', input: 'textarea', label: 'Notes' } as const;
/** What `notes` composes to with nothing more said about it. */
const plainNotes = { ...notes, conditions: true, required: false, reask: false };

describe('composeFreeForm', () => {
  test('fills in what a question leaves out, and keeps the order', () => {
    const conditions = { field: 'notes', operator: 'equals', value: 'x' } as const;
    expect(composeFreeForm([notes, { ...notes, key: 'more', conditions, required: true }])).toEqual(
      [plainNotes, { ...plainNotes, key: 'more', conditions, required: true }],
    );
  });

  test('takes options as objects, text and numbers', () => {
    const options = [{ id: 'a', value: 1, label: 'A', conditions: false }, 'B', 3];
    const [question] = composeFreeForm([{ ...notes, options }]);
    expect(question?.options).toEqual([
      { id: 'a', value: 1, label: 'A', conditions: false },
      { value: 'B', label: 'B', conditions: true },
      { value: 3, label: '3', conditions: true },
    ]);
  });

  test('takes a default of any type, and when to ask anyway', () => {
    const reask = { field: 'stage', operator: 'equals', value: 'final' } as const;
    const defaults = { Boolean: false, Int: 0, Float: 1.5, 'String[]': ['a'], 'Int[]': [1, 5] };
    for (const [type, value] of Object.entries(defaults)) {
      const question = { ...notes, type: type as ValueType, default: value, reask };
      expect(composeFreeForm([question])).toMatchObject([{ default: value, reask }]);
    }
  });

  test('leaves behind what is empty or not its own', () => {
    const extra = { ...notes, description: null, conditions: null, options: [], cost: 9 };
    expect(composeFreeForm([extra])).toEqual([plainNotes]);
    const option = { value: 'a', label: 'A', description: null, cost: 9 };
    const [question] = composeFreeForm([{ ...notes, options: [option] }]);
    expect(question?.options).toEqual([{ value: 'a', label: 'A', conditions: true }]);
  });

  test('keeps conditions that are false: never shown', () => {
    expect(composeFreeForm([{ ...notes, conditions: false }])).toEqual([
      { ...plainNotes, conditions: false },
    ]);
  });

  const refused: Record<string, [Partial<Question>[], string]> = {
    'the same question twice': [[{}, {}], 'notes is asked twice'],
    'an answer inside another': [
      [{ key: 'rules.max' }, { key: 'rules' }],
      "rules.max is inside another question's",
    ],
    'a key that names the context': [[{ key: 'actor:User' }], 'actor:User is not a key'],
    'a key that is a list position': [[{ key: 'players.0' }], 'players.0 is not a key'],
    'a key that every object has': [[{ key: 'a.constructor' }], 'a.constructor is not a key'],
    'a type that does not exist': [[{ type: 'Decimal' as never }], 'notes has the type Decimal'],
    'an input that does not exist': [[{ input: 'picker' as never }], 'notes has the input picker'],
    'a question without a label': [[{ label: '' }], 'notes has no label'],
    'a default of another type': [
      [{ type: 'Int', default: '5' }],
      'the default of notes, "5", is not a Int',
    ],
    'a default of 0 for a Boolean': [
      [{ type: 'Boolean', default: 0 }],
      'the default of notes, 0, is not a Boolean',
    ],
    'a default range the wrong way round': [
      [{ type: 'Int[]', input: 'range', default: [9, 3] }],
      'the default of notes, [9,3], is not a Int[]',
    ],
    'a default on a day that does not exist': [
      [{ type: 'DateTime', default: '2027-02-30' }],
      'the default of notes, "2027-02-30", is not a DateTime',
    ],
    'one value as the default of a list': [
      [{ type: 'Int[]', default: 5 }],
      'the default of notes, 5, is not a Int[]',
    ],
    'an option that cannot be picked': [
      [{ options: [{ label: 'A' } as never] }],
      'the option A needs an id',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => composeFreeForm(questions.map((each) => ({ ...notes, ...each })))).toThrow(
        message,
      );
    });
});
