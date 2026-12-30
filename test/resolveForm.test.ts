import { describe, expect, test } from 'bun:test';
import type { Condition } from '@inixiative/json-rules';
import { compileForm, type FormQuestion, resolveForm, settleContext } from '../src';
import { answered, answerIs, checkbox, choice, organizationIs, questionIn, text } from './fixtures';

const resolve = (questions: FormQuestion[], draft: Record<string, unknown>, context = {}) =>
  resolveForm({ form: compileForm({ id: 'form', questions }), draft, context });

describe('resolveForm', () => {
  test('keeps a hidden answer in the draft and out of what is sent', () => {
    const questions = [text('why', { showWhen: answerIs('leaving', true) }), checkbox('leaving')];
    const draft = Object.freeze({ leaving: false, why: 'moving' });
    expect(resolve(questions, draft).answers).toEqual({ leaving: false });
    expect(resolve(questions, { ...draft, leaving: true }).answers).toEqual({
      leaving: true,
      why: 'moving',
    });
  });

  const delivery = choice('delivery', {
    post: answered('country', { operator: 'in', value: ['US', 'FR'] }),
    express: answerIs('country', 'US'),
    pickup: answerIs('country', 'US'),
  });
  const shipping = [
    delivery,
    text('country'),
    text('note', { showWhen: answerIs('delivery', 'post') }),
  ];

  test('offers the options that apply', () => {
    const form = resolve(shipping, { country: 'US', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ shown: true, value: 'express' });
    expect(form.answers).toEqual({ country: 'US', delivery: 'express' });
  });

  test('hides a single option, sends it, and lets later conditions read it', () => {
    const form = resolve(shipping, { country: 'FR', delivery: 'express' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'automatic', shown: false });
    expect(form.answers).toEqual({ country: 'FR', delivery: 'post' });
    expect(questionIn(form, 'note').shown).toBe(true);
  });

  test('sends nothing when no option is left, even if required', () => {
    const form = resolve([{ ...delivery, requiredWhen: true }, text('country')], { country: 'JP' });
    expect(questionIn(form, 'delivery')).toMatchObject({ status: 'hidden', value: undefined });
    expect(form).toMatchObject({ answers: { country: 'JP' }, valid: true });
  });

  test('treats a pick that is no longer offered as unanswered', () => {
    const questions = [
      choice(
        'size',
        { s: undefined, m: undefined, l: answerIs('tall', true) },
        { requiredWhen: true },
      ),
      checkbox('tall'),
    ];
    const form = resolve(questions, { size: 'l', tall: false });
    expect(form.answers).toEqual({ tall: false });
    expect(form.issues).toEqual([{ questionId: 'size', code: 'required' }]);
  });

  test('keeps showing a choose-several question with one option left', () => {
    const several = choice('extras', { gift: undefined }, { kind: 'multiChoice' });
    expect(questionIn(resolve([several], {}), 'extras')).toMatchObject({ shown: true, value: [] });
    expect(resolve([several], { extras: ['gift', 'gone'] }).answers).toEqual({ extras: ['gift'] });
  });

  test('reads a checkbox as true or false, and needs a tick when required', () => {
    const agree = checkbox('agree', { requiredWhen: true });
    expect(resolve([agree], {})).toMatchObject({ answers: { agree: false }, valid: false });
    expect(resolve([agree], { agree: true }).valid).toBe(true);
  });

  test('requires from the finished answers, both ways round', () => {
    const exists = { operator: 'exists' };
    const questions = [
      text('email', { requiredWhen: answered('phone', exists) }),
      text('phone', { requiredWhen: answered('email', exists) }),
    ];
    expect(resolve(questions, {}).valid).toBe(true);
    expect(resolve(questions, { email: 'a@b.c' }).issues).toEqual([
      { questionId: 'phone', code: 'required' },
    ]);
  });

  test('reads the context, which a draft cannot replace', () => {
    const showWhen = { field: 'actor:User.role', operator: 'equals', value: 'admin' } as Condition;
    const questions = [text('audit', { showWhen })];
    const draft = { audit: 'x', 'actor:User': { role: 'admin' } };
    expect(resolve(questions, draft, { 'actor:User': { role: 'guest' } }).answers).toEqual({});
    expect(resolve(questions, draft, { 'actor:User': { role: 'admin' } }).answers).toEqual({
      audit: 'x',
    });
  });

  test('refuses an answer of the wrong type', () => {
    const form = resolve([{ questionId: 'age', kind: 'number', label: 'Age' }], { age: '12' });
    expect(form).toMatchObject({
      answers: {},
      issues: [{ questionId: 'age', code: 'invalidType' }],
    });
  });

  for (const date of ['2024-02-31', '2023-02-29', '2024-13-01', '2024-1-1', 'soon'])
    test(`refuses ${date} as a date, with a condition on it`, () => {
      const early = answered('on', { dateOperator: 'before', value: '2026-01-01' } as never);
      const questions: FormQuestion[] = [
        { questionId: 'on', kind: 'date', label: 'On' },
        text('why', { showWhen: early }),
      ];
      expect(resolve(questions, { on: date, why: 'x' })).toMatchObject({
        answers: {},
        issues: [{ questionId: 'on', code: 'invalidType' }],
      });
      expect(resolve(questions, { on: '2024-02-29', why: 'x' }).answers).toEqual({
        on: '2024-02-29',
        why: 'x',
      });
    });

  test('ignores what a draft inherits', () => {
    expect(resolve([text('constructor'), text('toString')], {})).toMatchObject({
      answers: {},
      valid: true,
    });
  });

  for (const questionPath of ['ask.uuid', 'ask["uuid"]', 'ask["the.uuid"]'])
    test(`names a question by ${questionPath}`, () => {
      const showWhen = {
        field: 'answers',
        arrayOperator: 'any',
        condition: { field: questionPath, operator: 'equals', value: 'a' },
      } as Condition;
      const form = compileForm({
        id: 'form',
        questionPath,
        questions: [text('b', { showWhen }), text('a')],
      });
      expect(resolveForm({ form, draft: { a: 'x', b: 'y' } }).answers).toEqual({ a: 'x', b: 'y' });
      expect(resolveForm({ form, draft: { b: 'y' } }).answers).toEqual({});
    });
});

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe('random forms', () => {
  test('the page without the context, and the server from the answers alone, agree', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const random = seeded(seed);
      const pick = <T>(values: readonly T[]): T =>
        values[Math.floor(random() * values.length)] as T;
      const context = { 'tenant:Organization': { tier: pick(['free', 'pro']) } };
      const questions: FormQuestion[] = [];
      for (let index = 0; index < 8; index++) {
        const test = (): Condition =>
          index === 0 || random() < 0.4
            ? organizationIs('tier', pick(['free', 'pro']))
            : answered(
                `q${Math.floor(random() * index)}`,
                { operator: pick(['equals', 'notEquals']), value: pick(['a', 'b', true]) },
                pick(['any', 'none']),
              );
        const nested = (depth: number): Condition => {
          if (depth === 0 || random() < 0.4) return test();
          const arm = () => nested(depth - 1);
          return pick<() => Condition>([
            () => ({ all: [arm(), arm()] }),
            () => ({ any: [arm(), arm()] }),
            () => ({ [pick(['all', 'any'])]: [] }) as unknown as Condition,
            () => ({ if: arm(), then: arm() }),
            () => ({ if: arm(), then: arm(), else: arm() }),
          ])();
        };
        const condition = () => (random() < 0.4 ? undefined : nested(2));
        const showWhen = condition();
        const requiredWhen = condition();
        const rest = {
          ...(showWhen !== undefined && { showWhen }),
          ...(requiredWhen !== undefined && { requiredWhen }),
        };
        const id = `q${index}`;
        const options = { a: condition(), b: condition(), c: condition() };
        questions.push(
          pick([
            text(id, rest),
            checkbox(id, rest),
            choice(id, options, rest),
            choice(id, options, { ...rest, kind: 'multiChoice' }),
          ]),
        );
      }
      const draft: Record<string, unknown> = {};
      for (const { questionId, kind } of questions)
        draft[questionId] =
          kind === 'multiChoice'
            ? ['a', 'b', 'c'].filter(() => random() < 0.5)
            : pick<unknown>(kind === 'boolean' ? [true, false, null] : ['a', 'b', 'c', null]);

      const form = compileForm({ id: 'form', questions: questions.reverse() });
      const server = resolveForm({ form, draft, context });
      expect(resolveForm({ form, draft: server.answers, context })).toEqual(server);

      const settled = settleContext({ form, context });
      expect(JSON.stringify(settled)).not.toContain('Organization');
      const page = resolveForm({ form: settled, draft });
      expect(page.answers).toEqual(server.answers);
      expect(page.issues).toEqual(server.issues);
    }
  });
});
