import { describe, expect, test } from 'bun:test';
import { buildForm, createDraft, displayForm, type FormQuestion } from '../src';
import { answerIs, checkbox, choice, text } from './fixtures';

const build = (questions: FormQuestion[]) =>
  buildForm({ definition: { id: 'form', questions }, context: {} });

describe('createDraft', () => {
  test('starts a new form with what is already known', () => {
    const form = build([
      text('company'),
      text('configuration.rounds', { type: 'Int', input: 'number' }),
      text('fee', { type: 'Decimal', input: 'number' }),
      text('day', { type: 'Date', input: 'date' }),
      text('dates', { type: 'DateRange', input: 'dateRange' }),
    ]);
    const start = new Date('2027-03-01T00:00:00Z');
    const record = {
      id: 'event-1',
      company: 'Acme',
      configuration: { rounds: 5 },
      fee: '12.50',
      day: start,
      dates: [start, '2027-03-05T00:00:00.000Z'],
    };
    expect(createDraft({ form, record })).toEqual({
      company: 'Acme',
      'configuration.rounds': 5,
      fee: 12.5,
      day: '2027-03-01',
      dates: ['2027-03-01', '2027-03-05'],
    });
  });

  const stored: Record<string, [Partial<FormQuestion>, unknown, unknown]> = {
    'a very small decimal': [
      { type: 'Decimal', input: 'number' },
      { toString: () => '1e-7' },
      1e-7,
    ],
    'a whole number kept as text': [{ type: 'Int', input: 'number' }, '5', 5],
    'an id kept as a number': [{}, 1, '1'],
    'a date that is not one': [{ type: 'Date', input: 'date' }, new Date('nope'), undefined],
  };
  for (const [name, [rest, value, entry]] of Object.entries(stored))
    test(`reads ${name}`, () => {
      expect(createDraft({ form: build([text('a', rest)]), record: { a: value } }).a).toEqual(
        entry as never,
      );
    });

  test('picks up a paused form where it was left, hidden answers included', () => {
    const form = build([
      checkbox('gift'),
      text('note', { showWhen: answerIs('gift', true) }),
      text('company'),
    ]);
    const saved = JSON.parse(
      JSON.stringify({ gift: false, note: 'Happy birthday', company: null }),
    );
    const draft = createDraft({ form, record: { company: 'Acme' }, saved });
    expect(displayForm({ form, draft }).answers).toEqual({ gift: false });
    expect(displayForm({ form, draft: { ...draft, gift: true } }).answers).toEqual({
      gift: true,
      note: 'Happy birthday',
    });
  });

  test('does not send a known answer the form no longer offers', () => {
    const form = build([choice('plan', { a: undefined, b: undefined }, { requiredWhen: true })]);
    const draft = createDraft({ form, record: { plan: 'retired' } });
    expect(displayForm({ form, draft })).toMatchObject({ answers: {}, valid: false });
  });
});
