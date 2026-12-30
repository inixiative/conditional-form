import { describe, expect, test } from 'bun:test';
import { composeFreeForm, type Question } from '../src';

const notes = { key: 'notes', type: 'String', input: 'textarea', label: 'Notes' } as const;
/** What `notes` composes to with nothing more said about it. */
const plainNotes = { ...notes, conditions: true, requiredWhen: false };

describe('composeFreeForm', () => {
  test('fills in what a question leaves out, and keeps the order', () => {
    const conditions = { field: 'notes', operator: 'equals', value: 'x' } as const;
    expect(
      composeFreeForm([notes, { ...notes, key: 'more', conditions, requiredWhen: true }]),
    ).toEqual([plainNotes, { ...plainNotes, key: 'more', conditions, requiredWhen: true }]);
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
    'a type that does not exist': [[{ type: 'picklist' as never }], 'notes has the type picklist'],
    'an input that does not exist': [[{ input: 'picker' as never }], 'notes has the input picker'],
    'an option that cannot be picked': [
      [{ options: [{ label: 'A' } as never] }],
      'the option A has no id or value',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => composeFreeForm(questions.map((each) => ({ ...notes, ...each })))).toThrow(
        message,
      );
    });
});
