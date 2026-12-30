import type { LensFieldMap } from '@inixiative/json-rules';

/** The answers as conditions read them: one row per answer, naming its question by id. Stitch it
 *  with your own maps to build the lens conditions are authored and validated in. */
export const formFieldMap: LensFieldMap = {
  models: {
    FormAnswers: {
      fields: {
        answers: {
          kind: 'object',
          type: 'FormAnswer',
          isList: true,
          relationName: 'FormAnswers',
          fromFields: [],
          toFields: [],
        },
      },
    },
    FormAnswer: {
      fields: {
        value: { kind: 'scalar', type: 'Json' },
        question: {
          kind: 'object',
          type: 'Question',
          relationName: 'FormAnswerQuestion',
          fromFields: [],
          toFields: [],
        },
      },
    },
    Question: {
      fields: {
        id: { kind: 'scalar', type: 'String', isId: true },
        label: { kind: 'scalar', type: 'String' },
      },
    },
  },
  enums: {},
};
