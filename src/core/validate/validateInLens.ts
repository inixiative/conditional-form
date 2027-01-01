import {
  createLens,
  type FieldMapEntry,
  type LensFieldMap,
  listFields,
  type ModelNarrowing,
  pathSegments,
  validateNarrowing,
  validateRuleInLens,
} from '@inixiative/json-rules';
import { invariant, mapValues } from 'es-toolkit';
import { isList } from '../shared/isList';
import { listConditions } from '../shared/listConditions';
import { mapTests } from '../shared/mapTests';
import type { ComposedQuestion } from '../shared/types';

/** What conditions can read besides the answers. */
export type ReadableModels = {
  /** Your field maps, by where a model comes from. */
  maps: { actor?: LensFieldMap; context?: LensFieldMap };
  /** The models you pass to `serveForm`, such as `actor:User`, each with the relations you load on it
   *  and the fields to keep out of conditions. */
  relations: Readonly<Record<string, ModelNarrowing>>;
};

/** Every name that is not an answer's must be in a model that conditions can read, and what it is
 *  compared with must fit it. The form is a model too here, with the answers as its columns. */
export const validateInLens = (
  questions: readonly ComposedQuestion[],
  { maps, relations }: ReadableModels,
): void => {
  const conditions = questions.flatMap(listConditions);
  const readAsLists = new Set<unknown>();
  for (const condition of conditions)
    mapTests(condition, (test) => {
      if (typeof test === 'object' && 'arrayOperator' in test) readAsLists.add(test.field);
      return test;
    });

  const answers: Record<string, FieldMapEntry> = {};
  for (const path of conditions.flatMap(listFields)) {
    const [name = ''] = pathSegments(path);
    if (!name.includes(':')) answers[name] = { kind: 'scalar', type: 'Json' };
  }
  const models = mapValues(relations, (_, name): FieldMapEntry => {
    const question = questions.find(({ model }) => name === `context:${model}`);
    return {
      kind: 'bridge',
      type: name,
      isList: question ? isList(question.type) : readAsLists.has(name),
    };
  });
  const lens = {
    parent: createLens({
      maps: { ...maps, form: { models: { Form: { fields: { ...answers, ...models } } } } },
      mapName: 'form',
      model: 'Form',
    }),
    root: { relations },
  };
  const [mistake] = validateNarrowing(lens).errors;
  invariant(!mistake, `the models that conditions can read: ${mistake?.path}: ${mistake?.message}`);

  for (const question of questions)
    for (const condition of listConditions(question)) {
      const [error] = validateRuleInLens(condition, lens).errors;
      invariant(!error, `${question.key} reads ${error?.path}: ${error?.message}`);
    }
};
