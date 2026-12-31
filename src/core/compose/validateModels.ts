import { invariant, isPlainObject } from 'es-toolkit';
import { validateName } from '../validate/validateName';
import { COLUMNS } from './columns';

/** A misspelled name would otherwise read as an empty column. */
export const validateModels = (models: unknown): void => {
  invariant(isPlainObject(models), 'conditionalForm.models must be an object');
  for (const [part, model] of Object.entries(models)) {
    const known = Object.hasOwn(COLUMNS, part) && COLUMNS[part as keyof typeof COLUMNS];
    invariant(known, `conditionalForm.models has no ${part}`);
    const allowed = part === 'question' ? ['columns', 'types', 'inputs'] : ['columns'];
    const other = Object.keys(model ?? {}).find((name) => !allowed.includes(name));
    invariant(!other, `conditionalForm.models.${part} has no setting for ${other}`);
    for (const [column, path] of Object.entries(model?.columns ?? {})) {
      invariant(Object.hasOwn(known, column), `a ${part} has no column ${column} to name`);
      const isName = path === undefined || (path && typeof path === 'string');
      invariant(isName, `${part}.${column} must name a column`);
    }
    for (const [kind, names] of [
      ['type', model?.types],
      ['input', model?.inputs],
    ] as const) {
      for (const ours of Object.keys(names ?? {}))
        validateName('conditionalForm.models', kind, ours);
      const yours = Object.values(names ?? {}).flat();
      invariant(
        yours.every((name) => name && typeof name === 'string'),
        `each ${kind} must be given a name of yours, or a list of them`,
      );
      const twice = yours.find((name, index) => yours.indexOf(name) !== index);
      invariant(!twice, `${twice} is given to more than one ${kind}`);
    }
  }
};
