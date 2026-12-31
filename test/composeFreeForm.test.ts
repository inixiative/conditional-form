import { describe, expect, test } from 'bun:test';
import { composeFreeForm, type ValueType } from '../src';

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
    const options = [{ id: 'a', value: 1, label: 'A', conditions: false }, 'B'];
    const [letters, numbers] = composeFreeForm([
      { ...notes, options, default: 'a' },
      { ...notes, key: 'rounds', type: 'Int[]', options: [3, { id: 0, label: 'None' }] },
    ]);
    expect(letters?.options).toEqual([
      { id: 'a', value: 1, label: 'A', conditions: false },
      { value: 'B', label: 'B', conditions: true },
    ]);
    expect(numbers?.options).toEqual([
      { value: 3, label: '3', conditions: true },
      { id: 0, label: 'None', conditions: true },
    ]);
  });

  test('takes an empty text default as none', () => {
    expect(composeFreeForm([{ ...notes, default: '' }])).toEqual([plainNotes]);
  });

  test('takes a default of any type, and when to ask anyway', () => {
    const reask = { field: 'stage', operator: 'equals', value: 'final' } as const;
    const defaults = { Boolean: false, Int: 0, Float: 1.5, 'String[]': ['a'], 'Int[]': [1, 5] };
    for (const [type, value] of Object.entries(defaults)) {
      const question = { ...notes, type: type as ValueType, default: value, reask };
      expect(composeFreeForm([question])).toMatchObject([{ default: value, reask }]);
    }
  });

  describe('a write-in', () => {
    const source = {
      key: 'info.source',
      type: 'String',
      input: 'select',
      label: 'Source',
    } as const;
    const other = { value: 'other', label: 'Other', writeIn: true };
    const text = {
      key: 'info.sourceWriteIn',
      type: 'String',
      input: 'text',
      label: 'Other',
      required: true,
      reask: false,
    };

    test('asks for text right after, when it is picked', () => {
      const [question, writeIn, last] = composeFreeForm([
        { ...source, options: ['friend', other] },
        notes,
      ]);
      expect(question?.options?.[1]).toEqual({ value: 'other', label: 'Other', conditions: true });
      expect(writeIn).toEqual({
        ...text,
        conditions: { field: 'info.source', operator: 'in', value: ['other'] },
      } as never);
      expect(last?.key).toBe('notes');
    });

    test('can be several options of which one is picked, by id', () => {
      const event = { id: 'event', label: 'Event', writeIn: true };
      expect(composeFreeForm([{ ...source, options: [event, other] }])[1]).toEqual({
        ...text,
        label: 'Source',
        conditions: { field: 'info.source', operator: 'in', value: ['event', 'other'] },
      } as never);
    });

    test('is one option when several are picked', () => {
      const several = { ...source, type: 'String[]', input: 'checkboxes' } as const;
      expect(composeFreeForm([{ ...several, options: ['friend', other] }])[1]).toMatchObject({
        conditions: { field: 'info.source', operator: 'contains', value: 'other' },
      });
      const options = [other, { ...other, value: 'event' }];
      expect(() => composeFreeForm([{ ...several, options }])).toThrow(
        'info.source takes several picks, so one option can be a write-in',
      );
    });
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
});
