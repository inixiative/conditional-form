import { describe, expect, test } from 'bun:test';
import { act, renderHook } from '@testing-library/react';
import { useCallback, useState } from 'react';
import { type BuiltForm, buildForm, type FormDraft, type FormQuestion } from '../src';
import { type UpdateDraft, useConditionalForm } from '../src/react';
import { answerIs, checkbox, choice, organizationIs, questionIn, several, text } from './fixtures';

const build = (questions: FormQuestion[], context = {}) =>
  buildForm({ definition: { id: 'form', questions }, context });

const form = build([
  text('note', { showWhen: answerIs('gift', true) }),
  checkbox('gift'),
  choice('extras', { ribbon: answerIs('gift', true), box: undefined, bag: undefined }, several),
  text('players', { type: 'IntRange', input: 'numberRange' }),
]);

const useHarness = () => {
  const [value, setValue] = useState<FormDraft>({});
  const [commits, setCommits] = useState<(boolean | undefined)[]>([]);
  const update = useCallback<UpdateDraft>((patch, options) => {
    setValue((draft) => ({ ...draft, ...patch }));
    setCommits((all) => [...all, options?.commit]);
  }, []);
  return { ...useConditionalForm({ form, value, update }), draft: value, commits };
};

const setup = () => {
  const { result } = renderHook(useHarness);
  const node = (key: string) => questionIn(result.current, key);
  const write = (key: string, value: unknown) =>
    act(() => (node(key).set as (next: unknown) => void)(value));
  return { result, node, write };
};

describe('useConditionalForm', () => {
  test('brings back what was typed when a question returns', () => {
    const { result, node, write } = setup();
    write('gift', true);
    write('note', 'Happy birthday');
    write('gift', false);
    expect(node('note').shown).toBe(false);
    expect(result.current.answers).toEqual({ gift: false });
    write('gift', true);
    expect(node('note').value).toBe('Happy birthday');
  });

  test('keeps a withheld pick through an edit of the others', () => {
    const { result, node, write } = setup();
    write('gift', true);
    write('extras', ['ribbon']);
    write('gift', false);
    const extras = node('extras');
    if (extras.type !== 'String[]') throw new Error('extras is a list');
    act(() => extras.toggle('box'));
    expect(result.current.answers.extras).toEqual(['box']);
    write('gift', true);
    expect(result.current.answers.extras).toEqual(['ribbon', 'box']);
  });

  test('commits a tick at once and leaves typing to be grouped', () => {
    const { result, node, write } = setup();
    write('gift', true);
    write('note', 'H');
    act(() => node('note').clear());
    expect(result.current.commits).toEqual([true, false, true]);
    expect(result.current.draft.note).toBeNull();
  });

  test('keeps half a range to draw, and sends it once both ends are in', () => {
    const { result, node, write } = setup();
    write('players', [8, null]);
    expect(node('players')).toMatchObject({ entered: [8, null], value: undefined, valid: false });
    write('players', [8, 32]);
    expect(result.current.answers.players).toEqual([8, 32]);
  });

  test('follows the form it is given, and keeps its result while nothing changes', () => {
    const buildFor = (tier: string) =>
      build([text('audit', { showWhen: organizationIs('tier', 'pro') })], {
        'tenant:Organization': { tier },
      });
    const value = {};
    const update = () => {};
    const { result, rerender } = renderHook(
      (built: BuiltForm) => useConditionalForm({ form: built, value, update }),
      { initialProps: buildFor('free') },
    );
    expect(result.current.questions).toEqual([]);
    const pro = buildFor('pro');
    rerender(pro);
    const second = result.current;
    expect(questionIn(second, 'audit').shown).toBe(true);
    rerender(pro);
    expect(result.current).toBe(second);
  });
});
