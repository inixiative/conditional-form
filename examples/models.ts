import type { LensFieldMap } from '@inixiative/json-rules';
import type { FormConfig } from '../src';

type Fields = LensFieldMap['models'][string]['fields'];

const column = { kind: 'scalar', type: 'String' } as const;
const model = (fields: Fields = {}) => ({ fields: { id: { ...column, isId: true }, ...fields } });
const relationTo = (type: string, from: string): Fields[string] => ({
  kind: 'object',
  type,
  relationName: type,
  fromFields: [from],
  toFields: ['id'],
});

/** False polymorphic: `resourceModel` names the model, and that model's own column holds the id. */
const resource: Fields = {
  resourceModel: column,
  category: relationTo('Category', 'resourceCategoryId'),
  template: relationTo('Template', 'resourceTemplateId'),
};
const axes = [
  {
    field: 'resourceModel',
    fkMap: { Category: ['resourceCategoryId'], Template: ['resourceTemplateId'] },
  },
];

/** With Prisma, `toFieldMap` from json-rules makes this from the schema. */
const app: LensFieldMap = {
  enums: {},
  models: {
    Level: model(),
    Category: model(),
    Template: model({
      category: relationTo('Category', 'categoryId'),
      levels: { ...relationTo('Level', 'id'), isList: true, fromFields: [], toFields: [] },
    }),
    Question: model(),
    Option: model({ question: relationTo('Question', 'questionId') }),
    FormQuestion: model({ question: relationTo('Question', 'questionId') }),
    ResourceQuestion: model({ question: relationTo('Question', 'questionId'), ...resource }),
    ResourceOption: model({ option: relationTo('Option', 'optionId'), ...resource }),
  },
};

export const config: FormConfig = {
  fieldMapSet: { maps: { app } },
  models: [
    {
      key: 'levelId',
      type: 'String',
      input: 'select',
      label: 'Level',
      model: 'app:Level',
      requiredWhen: true,
    },
    {
      key: 'categoryId',
      type: 'String',
      input: 'select',
      label: 'Category',
      model: 'app:Category',
      requiredWhen: true,
    },
    {
      key: 'templateId',
      type: 'String',
      input: 'select',
      label: 'Template',
      model: 'app:Template',
      dependsOn: ['category', 'levels'],
      requiredWhen: true,
    },
  ],
  questions: {
    model: 'app:Question',
    formJunction: 'app:FormQuestion',
    junction: { model: 'app:ResourceQuestion', axes },
  },
  options: { model: 'app:Option', junction: { model: 'app:ResourceOption', axes } },
};
