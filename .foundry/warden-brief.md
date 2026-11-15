# conditional-form, for its Wardens

conditional-form (`@inixiative/conditional-form`, 0.1.0) is a small published Bun/TypeScript
package that generates and validates forms from model configurations. Each field and each option
shows or hides by an `@inixiative/json-rules` condition. The README marks it **Paused**: it is
not maintained and not recommended for use, so a change here should be a fix or a revival that
Aron has asked for.

## Shape of the repository

- Two entries built by tsup to `dist/`: `.` (`src/index.ts`, which also re-exports the React
  layer) and `./react` (`src/react/index.ts`). The root `index.ts` is a bun-init leftover.
- Core: `src/generateForm.ts` with `src/helpers/` (model-selector fields, element fields grouped
  by key), `src/validation/validateFormSubmission.ts`, and the types in `src/types/` and
  `src/validation/types.ts`.
- React: `src/react/components/` (`DynamicForm` with `.Models` and `.Options`, `FieldRenderer`,
  `VisualizationField`, the field components in `visualizations/`, `defaults/shadcnComponents`),
  `src/react/hooks/`, `src/react/utils/extractDependencies.ts`, `src/react/sampleData.ts`.
- `db/prisma/`: schema fragments for the form-element tables, not built.
- `test/`: `bun test` over the generator and validator. `test-react-app/`: a Vite demo.
- Check: `bun test` and `bun run build`. There is no CI, lint or check script, and `tsc --noEmit`
  has known errors on main. Docs: `README.md`, `TESTING.md`, `docs/visualizations/`.

## Rules that hold everywhere

- Every element and option needs `conditions` (`true` for always): json-rules `check` throws on
  `undefined`, which breaks validation and hides the option in the renderer.
- The condition context is the form values plus `<key>Model` (the selected record of each model
  group) plus any extra context passed in.
- `validateFormSubmission` regenerates the schema from the models and never trusts the submitted
  shape: `updated` keeps only schema, model and exempt keys.

## Words used here

model group, record, form element, option, visualization, condition, model selector, schema,
field definition, exempt field, additional context, visible option, auto-select.
