import { invariant, isPlainObject } from 'es-toolkit';
import { COLUMNS } from './columns';
import { validateName } from './validateName';

/** A misspelled name would otherwise read as an empty column. */
export const validateModels = (models: unknown): void => {
  invariant(isPlainObject(models), 'conditionalForm.models must be an object');
  for (const [part, model] of Object.entries(models)) {
    const known = Object.hasOwn(COLUMNS, part) && COLUMNS[part as keyof typeof COLUMNS];
    invariant(known, `conditionalForm.models has no ${part}`);
    invariant(isPlainObject(model), `conditionalForm.models.${part} must be an object`);
    const { columns = {}, ...others } = model;
    const { types = {}, inputs = {}, ...rest } = part === 'question' ? others : {};
    const [other] = Object.keys(part === 'question' ? rest : others);
    invariant(!other, `conditionalForm.models.${part} has no setting for ${other}`);
    for (const [column, path] of Object.entries(columns)) {
      invariant(Object.hasOwn(known, column), `a ${part} has no column ${column} to name`);
      invariant(path && typeof path === 'string', `${part}.${column} must name a column`);
    }
    for (const [name, type] of Object.entries(types)) validateName(name, 'type', type);
    for (const [name, input] of Object.entries(inputs)) validateName(name, 'input', input);
  }
};
