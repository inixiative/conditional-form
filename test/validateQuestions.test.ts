import { describe, expect, test } from 'bun:test';
import { type ComposedQuestion, validateQuestions } from '../src';
import { answerIs, choice, organizationIs, text } from './fixtures';

const [a, b, c] = ['a', 'b', 'c'].map((key) => answerIs(key, 'x'));
const inTier = (tier: string, condition = b) => ({
  all: [organizationIs('tier', tier), condition],
});

describe('validateQuestions', () => {
  const refused: Record<string, [ComposedQuestion[], string]> = {
    'a question that reads itself': [[text('a', { conditions: a })], 'a reads a'],
    'a longer loop': [
      [text('a', { conditions: b }), text('b', { conditions: c }), text('c', { conditions: a })],
      'questions decide each other: a reads b reads c reads a',
    ],
    'a loop through an option': [
      [choice('a', { x: b, y: undefined }), text('b', { conditions: a })],
      'a reads b reads a',
    ],
    'a loop that no one person can meet': [
      [
        text('a', { conditions: inTier('free') as never }),
        text('b', { conditions: inTier('pro', a) as never }),
      ],
      'a reads b reads a',
    ],
    'two questions with one key': [[text('a'), text('a')], 'a is asked twice'],
    'a condition on what is around a question': [
      [text('fit.size'), text('b', { required: answerIs('fit', 'x') })],
      'b reads fit, which is no question; read one in it, such as fit.size',
    ],
  };
  for (const [name, [questions, message]] of Object.entries(refused))
    test(`refuses ${name}`, () => {
      expect(() => validateQuestions(questions)).toThrow(message);
    });

  test('accepts questions that only require or ask again for each other, and ones not asked', () => {
    validateQuestions([
      text('a', { required: b, default: 'x', reask: b }),
      text('b', { required: a, default: 'x', reask: a, conditions: c }),
    ]);
  });
});
