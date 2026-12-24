import type { ModelGroup, FormElement } from '../types';

export const groupFieldsByKey = <Model = any, TResource extends string = string>(
  records: ModelGroup<Model, TResource>['records'],
  modelKey: string
): Record<string, FormElement[]> => {
  const fieldsByKey: Record<string, FormElement[]> = {};
  const elementToModels: Record<string, string[]> = {};
  // A rule reads `a.b` as `b` inside `a`; brackets name one key.
  const modelField = /[.[\]]/.test(modelKey) ? `["${modelKey}"]` : modelKey;
  
  for (const model of records) {
    for (const element of model.elements ?? []) {
      fieldsByKey[element.key] ??= [];
      elementToModels[element.formElement.id] ??= [];
      
      elementToModels[element.formElement.id].push(model.id);
      
      if (!fieldsByKey[element.key].find(e => e.id === element.formElement.id)) {
        fieldsByKey[element.key].push({ ...element.formElement });
      }
    }
  }
  
  for (const fields of Object.values(fieldsByKey)) {
    for (const formElement of fields) {
      const modelIds = elementToModels[formElement.id];
      const modelConditions = modelIds.map(id => ({
        field: modelField,
        operator: 'equals',
        value: id
      }));
      
      const additionalConditions = modelIds.length === 1 
        ? modelConditions[0]
        : { any: modelConditions };
      
      if (!formElement.conditions || formElement.conditions === true) {
        formElement.conditions = additionalConditions;
      } else {
        formElement.conditions = {
          all: [formElement.conditions, additionalConditions]
        };
      }
    }
  }
  
  return fieldsByKey;
};