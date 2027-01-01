import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { type ComposedQuestion, composeFreeForm, type Question, validateForm } from '../src';
import { answered, answerIs, choice, text } from './fixtures';

const [a, b, c] = ['a', 'b', 'c'].map((key) => answerIs(key, 'x')) as [
  Condition,
  Condition,
  Condition,
];
const notes = { key: 'notes', type: 'String', input: 'textarea', label: 'Notes' } as const;

describe('validateForm', () => {
  const below = 'a reads b, which is not above it';
  const refused: Record<string, [ComposedQuestion[], string]> = {
    'a question that reads one below it': [[text('a', { conditions: b }), text('b')], below],
    'an option that does': [[choice('a', { x: undefined, y: b }), text('b')], below],
    'a requirement that does': [[text('a', { required: b }), text('b')], below],
    'asking again for one below': [[text('a', { default: 'x', reask: b }), text('b')], below],
    'reading into one below': [
      [text('a', { conditions: answered('b[0]', { operator: 'exists' }) }), text('b')],
      below,
    ],
    'comparing with one below': [
      [
        text('c'),
        text('a', { conditions: answered('c', { operator: 'equals', path: 'b' }) }),
        text('b'),
      ],
      below,
    ],
    'a question that reads itself': [
      [text('a', { required: a })],
      'a reads a, which is not above it',
    ],
    'a condition on what is around a question': [
      [text('fit.size'), text('b', { required: answerIs('fit', 'x') })],
      'b reads fit, which is no question; read one in it, such as fit.size',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => validateForm(questions)).toThrow(message);
    });

  test('accepts questions that read the ones above, and ones not asked', () => {
    validateForm([
      text('a', { conditions: c }),
      choice('b', { x: a }, { conditions: a, required: a, default: 'x', reask: a }),
    ]);
  });

  test('accepts a form before its bindings are there', () => {
    validateForm([
      text('a'),
      text('b', { conditions: answered('a', { operator: 'in', bind: 'states' }) }),
    ]);
  });

  const refusedAlone: Record<string, [Partial<Question>[], string]> = {
    'the same question twice': [[{}, {}], 'notes is asked twice'],
    'a write-in above its option': [
      [
        { writeInFor: { question: 'source', option: 'other' } },
        { key: 'source', options: ['other'] },
      ],
      'notes reads source, which is not above it',
    ],
    'an answer inside another': [
      [{ key: 'rules.max' }, { key: 'rules' }],
      "rules.max is inside another question's",
    ],
    'an option whose id is not of the type': [
      [{ type: 'Int', options: [{ id: 'five', value: 5, label: 'Five' }] }],
      'picking Five answers notes with "five", which is not a Int',
    ],
    'an option that is not of the type, among several picks': [
      [{ type: 'String[]', options: ['a', 3] }],
      'picking 3 answers notes with 3, which is not a String',
    ],
    'a write-in for a question without a type': [
      [
        { type: undefined, options: ['other'] },
        { key: 'why', writeInFor: { question: 'notes', option: 'other' } },
      ],
      'notes has the type undefined',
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
      'the option A of notes needs an id',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refusedAlone))
    test(`refuses ${name}`, () => {
      expect(() =>
        validateForm(composeFreeForm(questions.map((each) => ({ ...notes, ...each })))),
      ).toThrow(message);
    });
});
