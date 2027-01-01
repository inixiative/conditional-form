import {
  createLens,
  endpointKey,
  type FieldMapEntry,
  type LensFieldMap,
  listFields,
  type ModelNarrowing,
  pathSegments,
  validateNarrowing,
  validateRuleInLens,
} from '@inixiative/json-rules';
import { invariant, mapValues, omit } from 'es-toolkit';
import { isList } from '../shared/isList';
import { listConditions } from '../shared/listConditions';
import type { ComposedQuestion } from '../shared/types';

/** One model that conditions can read: the related rows you load on it, and its fields to allow. */
type ReadableModel = Pick<ModelNarrowing, 'picks' | 'omits' | 'relations'> & {
  /** Whether you pass a list of its rows in the context. */
  isList?: boolean;
};

/** What conditions can read besides the answers. */
export type ReadableModels = {
  /** Your field maps, by where a model comes from. */
  maps: { actor?: LensFieldMap; context?: LensFieldMap };
  /** The models you pass to `serveForm`, by the names conditions use. */
  models: Readonly<Record<`${'actor' | 'context'}:${string}`, ReadableModel>>;
};

/** Every name that is not an answer's must be in a model that conditions can read, and what it is
 *  compared with must fit it. The form is a model too here, with the answers as its columns. */
export const validateInLens = (
  questions: readonly ComposedQuestion[],
  { maps, models }: ReadableModels,
): void => {
  const fields: Record<string, FieldMapEntry> = mapValues(models, (model, name) => {
    const question = questions.find(
      (each) => each.model && endpointKey({ fieldMap: 'context', model: each.model }) === name,
    );
    return {
      kind: 'bridge',
      type: name,
      isList: question ? isList(question.type) : model.isList,
    };
  });
  for (const path of questions.flatMap(listConditions).flatMap(listFields)) {
    const [name = ''] = pathSegments(path);
    if (!name.includes(':')) fields[name] = { kind: 'scalar', type: 'Json' };
  }
  const lens = {
    parent: createLens({
      maps: { ...maps, form: { models: { Form: { fields } } } },
      mapName: 'form',
      model: 'Form',
    }),
    root: { relations: mapValues(models, (model) => omit(model, ['isList'])) },
  };
  const [mistake] = validateNarrowing(lens).errors;
  invariant(!mistake, `The models that conditions can read are wrong. ${mistake?.message}`);

  for (const question of questions)
    for (const condition of listConditions(question)) {
      const [error] = validateRuleInLens(condition, lens).errors;
      invariant(
        !error,
        `${question.key} has a condition that cannot work. ${error?.path}: ${error?.message}`,
      );
    }
};
