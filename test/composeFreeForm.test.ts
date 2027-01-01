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
      options: ['friend', { id: 'other', value: 'x', label: 'Other' }],
    } as const;
    const writeInFor = { question: 'info.source', option: 'other' };
    const isOther = { field: 'info.source', operator: 'equals', value: 'other' } as const;

    test('is asked while its option is the answer, and its own conditions hold', () => {
      const [, writeIn] = composeFreeForm([source, { ...notes, writeInFor }]);
      expect(writeIn).toEqual({ ...composeFreeForm([notes])[0], writeInFor, conditions: isOther });
      const conditions = { field: 'size', operator: 'greaterThan', value: 5 } as const;
      expect(composeFreeForm([source, { ...notes, writeInFor, conditions }])[1]).toMatchObject({
        conditions: { all: [isOther, conditions] },
      });
    });

    test('waits for its option among several answers', () => {
      const several = { ...source, type: 'String[]', input: 'checkboxes' } as const;
      expect(composeFreeForm([several, { ...notes, writeInFor }])[1]).toMatchObject({
        conditions: { ...isOther, operator: 'contains' },
      });
    });

    test('is refused for an option that is not there', () => {
      for (const wrong of [
        { ...writeInFor, option: 'x' },
        { ...writeInFor, question: 'source' },
        { question: 'notes', option: 'other' },
      ]) {
        expect(() => composeFreeForm([source, { ...notes, writeInFor: wrong }])).toThrow(
          `notes is the write-in for "${wrong.option}" of ${wrong.question}, which has no such option`,
        );
      }
      const sizes = { ...source, type: 'Int', options: [1, 2] } as const;
      const asText = { question: 'info.source', option: '2' };
      expect(() => composeFreeForm([sizes, { ...notes, writeInFor: asText }])).toThrow(
        'notes is the write-in for "2" of info.source',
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
