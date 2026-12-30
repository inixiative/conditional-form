import {
  type Condition,
  type Lens,
  type LensNarrowing,
  listBindings,
  pathSegments,
  validateRule,
  validateRuleInLens,
} from '@inixiative/json-rules';
import { type QuestionReads, questionReads } from './questionReads';
import type { CompiledForm, FormDefinition, FormQuestion } from './types';

export type FormDefinitionIssue = {
  code: 'duplicateId' | 'invalidCondition' | 'unknownQuestion' | 'cycle';
  questionId: string;
  optionId?: string;
  message: string;
};

export class FormDefinitionError extends Error {
  readonly issues: readonly FormDefinitionIssue[];

  constructor(formId: string, issues: readonly FormDefinitionIssue[]) {
    super(`Form ${formId}: ${issues.map(({ message }) => message).join('; ')}`);
    this.name = 'FormDefinitionError';
    this.issues = issues;
  }
}

export type CompileFormOptions = {
  /** What a condition may read. Every condition is validated in it. */
  lens?: Lens | LensNarrowing;
};

type Site = { questionId: string; optionId?: string; condition: Condition; decidesAnswer: boolean };

const optionsOf = (question: FormQuestion) => ('options' in question ? question.options : []);

const sitesOf = (question: FormQuestion): Site[] => {
  const { questionId, showWhen, requiredWhen } = question;
  const sites: Site[] = [];
  if (showWhen !== undefined) sites.push({ questionId, condition: showWhen, decidesAnswer: true });
  if (requiredWhen !== undefined)
    sites.push({ questionId, condition: requiredWhen, decidesAnswer: false });
  for (const { optionId, showWhen: condition } of optionsOf(question))
    if (condition !== undefined)
      sites.push({ questionId, optionId, condition, decidesAnswer: true });
  return sites;
};

const duplicateIssues = (questions: readonly FormQuestion[]): FormDefinitionIssue[] => {
  const issues: FormDefinitionIssue[] = [];
  const questionIds = new Set<string>();
  for (const question of questions) {
    const { questionId } = question;
    if (questionIds.has(questionId))
      issues.push({ code: 'duplicateId', questionId, message: `${questionId} is asked twice` });
    questionIds.add(questionId);
    const optionIds = new Set<string>();
    for (const { optionId } of optionsOf(question)) {
      if (optionIds.has(optionId))
        issues.push({
          code: 'duplicateId',
          questionId,
          optionId,
          message: `${questionId} offers ${optionId} twice`,
        });
      optionIds.add(optionId);
    }
  }
  return issues;
};

const conditionProblem = (condition: Condition, lens?: Lens | LensNarrowing): string | null => {
  const shape = validateRule(condition, { target: 'check' });
  if (!shape.ok) return shape.errors.map(({ message }) => message).join(', ');
  const unfilled = listBindings(condition);
  if (unfilled.length > 0) return `leaves ${unfilled.join(', ')} unfilled; bind it first`;
  if (!lens) return null;
  const surface = validateRuleInLens(condition, lens);
  return surface.ok ? null : surface.errors.map(({ message }) => message).join(', ');
};

const orderOrCycle = (
  questionIds: readonly string[],
  reads: ReadonlyMap<string, ReadonlySet<string>>,
): { order: string[]; cycle?: string[] } => {
  const order: string[] = [];
  const done = new Set<string>();
  const path: string[] = [];

  const visit = (questionId: string): string[] | undefined => {
    if (done.has(questionId)) return undefined;
    const start = path.indexOf(questionId);
    if (start >= 0) return [...path.slice(start), questionId];
    path.push(questionId);
    for (const read of reads.get(questionId) ?? []) {
      const cycle = visit(read);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(questionId);
    order.push(questionId);
    return undefined;
  };

  for (const questionId of questionIds) {
    const cycle = visit(questionId);
    if (cycle) return { order, cycle };
  }
  return { order };
};

/** Checks a form and works out the order its questions are evaluated in, whatever order they are
 *  shown in. Throws {@link FormDefinitionError} with the problems found, at most one of them a
 *  cycle. */
export const compileForm = (
  definition: FormDefinition,
  { lens }: CompileFormOptions = {},
): CompiledForm => {
  const { id, questions, questionPath = 'question.id' } = definition;
  if (pathSegments(questionPath)[0] === 'value')
    throw new Error(`Form ${id}: questionPath starts at value, where a row holds its answer`);
  const issues = duplicateIssues(questions);
  const kindById = new Map(questions.map(({ questionId, kind }) => [questionId, kind]));
  const reads = new Map<string, Set<string>>();

  for (const { condition, decidesAnswer, ...at } of questions.flatMap(sitesOf)) {
    const name = at.optionId ? `${at.questionId}, option ${at.optionId}` : at.questionId;
    const problem = conditionProblem(condition, lens);
    if (problem) {
      issues.push({ ...at, code: 'invalidCondition', message: `${name}: ${problem}` });
      continue;
    }
    let read: QuestionReads;
    try {
      read = questionReads(condition, questionPath);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      issues.push({ ...at, code: 'invalidCondition', message: `${name}: ${reason}` });
      continue;
    }
    for (const unknown of read.questionIds.filter((questionId) => !kindById.has(questionId)))
      issues.push({
        ...at,
        code: 'unknownQuestion',
        message: `${name}: reads ${unknown}, which this form does not ask`,
      });
    for (const questionId of read.dateQuestionIds) {
      const kind = kindById.get(questionId);
      if (kind !== undefined && kind !== 'date')
        issues.push({
          ...at,
          code: 'invalidCondition',
          message: `${name}: compares ${questionId}, a ${kind} question, as a date`,
        });
    }
    if (!decidesAnswer) continue;
    const known = read.questionIds.filter((questionId) => kindById.has(questionId));
    reads.set(at.questionId, new Set([...(reads.get(at.questionId) ?? []), ...known]));
  }

  const { order, cycle } = orderOrCycle([...kindById.keys()], reads);
  if (cycle)
    issues.push({
      code: 'cycle',
      questionId: cycle[0] as string,
      message: `questions decide each other: ${cycle.join(' reads ')}`,
    });
  if (issues.length > 0) throw new FormDefinitionError(id, issues);

  return { id, questions, questionPath, evaluationOrder: order };
};
