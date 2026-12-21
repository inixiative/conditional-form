# @inixiative/conditional-form

> **Paused.** Not actively maintained and not recommended for use; it may be revived. One of the [inixiative](https://www.inixiative.com) projects; see [all of them](https://github.com/inixiative).

**Model-driven form schema generation, submission validation that strips hidden keys and replaces disallowed options, and React rendering backed by [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** MIT licensed.

## Three layers from one model list

| Layer | Entry point | What it does |
| --- | --- | --- |
| Schema generation | [`generateForm`](#generate-a-form-schema-from-models) | Builds selector fields and record-scoped field definitions from a list of model groups. |
| Submission validation | [`validateFormSubmission`](#validate-and-clean-submissions) | Strips hidden or unknown keys, fills defaults, swaps disallowed options, and reports invalid choices. |
| React renderer | [`@inixiative/conditional-form/react`](#render-in-react) | Renders only the fields and options whose conditions hold, with swappable input widgets. |

## Install

```bash
bun add @inixiative/conditional-form
# or
npm install @inixiative/conditional-form
```

`@inixiative/json-rules` (`^1.0.2`) and `lodash` (`^4.17.21`) install automatically as runtime dependencies (in `v0.1.0`, `@types/lodash` `^4.17.20` is also listed in `dependencies`). `react` (`^19.1.0`), `react-dom` (`^19.1.0`), and `typescript` (`^5.8.3`) are peer dependencies.

## Generate a form schema from models

Each `ModelGroup` represents a selectable set of records (such as games, templates, or products). Each record can attach form elements under `elements`. `generateForm` creates one selector field per group, then collects every attached element and scopes its `conditions` to the record that owns it.

```ts
import { generateForm, type ModelGroup } from '@inixiative/conditional-form';

const games: ModelGroup = {
  label: 'Game',
  key: 'gameId',
  records: [
    {
      id: 'chess',
      name: 'Chess',
      maxPlayers: 2,
      elements: [
        {
          key: 'rated',
          formElement: {
            id: 'el-rated',
            label: 'Rated Match',
            visualization: 'switch',
            conditions: true,
            defaultValue: true,
          },
        },
        {
          key: 'timeControl',
          formElement: {
            id: 'el-time-control',
            label: 'Time Control',
            visualization: 'select',
            conditions: true,
            defaultOptionId: 'rapid',
            options: [
              { id: 'blitz', label: 'Blitz (5 min)', value: 'blitz', conditions: true },
              { id: 'rapid', label: 'Rapid (15 min)', value: 'rapid', conditions: true },
              {
                id: 'classical',
                label: 'Classical (30 min)',
                value: 'classical',
                conditions: {
                  all: [
                    { field: 'rated', operator: 'equals', value: true },
                    { field: 'role', operator: 'equals', value: 'host' },
                  ],
                },
              },
            ],
          },
        },
      ],
    },
    {
      id: 'poker',
      name: 'Poker',
      maxPlayers: 9,
      elements: [
        {
          key: 'variant',
          formElement: {
            id: 'el-variant',
            label: 'Poker Variant',
            visualization: 'radio',
            conditions: true,
            options: [
              { id: 'holdem', label: "Texas Hold'em", value: 'holdem', conditions: true },
              { id: 'omaha', label: 'Omaha', value: 'omaha', conditions: true },
            ],
          },
        },
        {
          key: 'rebuyAllowed',
          formElement: {
            id: 'el-rebuy',
            label: 'Allow Rebuys',
            visualization: 'checkbox',
            conditions: { field: 'variant', operator: 'equals', value: 'holdem' },
          },
        },
        {
          key: 'tableSeats',
          formElement: {
            id: 'el-seats',
            label: 'Table Seats',
            visualization: 'number',
            conditions: { field: 'gameIdModel.maxPlayers', operator: 'greaterThan', value: 4 },
            defaultValue: 6,
          },
        },
      ],
    },
  ],
};

const schema = generateForm([games]);
// schema.order -> ['gameId', 'rated', 'timeControl', 'variant', 'rebuyAllowed', 'tableSeats']
// schema.fields.gameId[0].visualization -> 'radio' (<= 4 records uses 'radio', 5+ uses 'select')
// schema.fields.timeControl[0].defaultValue -> 'rapid' (resolved from defaultOptionId)
// schema.fields.rebuyAllowed[0].conditions -> {
//   all: [
//     { field: 'variant', operator: 'equals', value: 'holdem' },
//     { field: 'gameId', operator: 'equals', value: 'poker' },
//   ]
// }
```

- **`conditions` is a `@inixiative/json-rules` rule:** `{ field, operator, value }` compares one path in the context (operators such as `equals` and `greaterThan`); `all` and `any` wrap a list of rules as AND / OR; `true` always holds.
- **Selector fields come first:** Each `ModelGroup` emits a field at `modelGroup.key` with `isModel: true`, `conditions: true`, and `defaultValue` set to the first record's `id`. Option labels resolve in order: `record.label || record.name || record.title || String(record)`. Its generated options carry `conditions: undefined`. Validation skips model keys so it does not throw, while rendering hides any option whose `conditions` is `undefined` until set to `true`.
- **Condition scoping:** Every element's `conditions` is combined with `{ field: modelGroup.key, operator: 'equals', value: record.id }`. Records in one group sharing the same `formElement.id` merge into one `{ any: [...] }` condition; distinct IDs under the same `key` stay as separate entries in `schema.fields[key]`.
- **Condition context (`<key>Model` and `role`):** Conditions evaluate against a merged context: caller-supplied context first (here `role`, a value your app supplies alongside the submission; it is not a form field), then current submission values, then `<key>Model` (each group's selected record object, so `gameIdModel.maxPlayers` reads Poker's `maxPlayers: 9`).
- **Explicit `conditions` on options:** Pass `conditions: true` on every always-visible option. An option with `conditions: undefined` makes `@inixiative/json-rules` `check` throw in `validateFormSubmission`, and rendering hides it. An element may omit `conditions` (or pass `true`), and `generateForm` scopes it to its record.
- **Omit `options` on non-choice fields:** Leave `options` unset on `text`, `number`, `switch`, and single-toggle `checkbox` fields. Passing an empty array (`options: []`) tells `validateFormSubmission` that zero options are visible, which strips the submitted value.
- **`key` and `visualization` on each element:** The element `key` is the field name in `schema.fields`, `schema.order`, and the submission (`rated`, `timeControl`, and so on). `visualization` names the widget the React renderer draws (`switch`, `select`, `radio`, `checkbox`, and `number` here); validation ignores it.

## Validate and clean submissions

`validateFormSubmission(submission, models, exemptFields?, additionalContext?)` regenerates the schema from `models`, evaluates every field and option condition against the merged context, and returns `{ original, updated, changed, errors }`.

```ts
import { validateFormSubmission } from '@inixiative/conditional-form';

// 1. Disallowed option is replaced with the first visible option; hidden and unknown keys are stripped
const chessResult = validateFormSubmission(
  {
    gameId: 'chess',
    rated: true,
    timeControl: 'classical', // requires rated === true AND role === 'host'
    rebuyAllowed: true,       // belongs to poker, not chess
    staleField: 'drop',       // not in schema
  },
  [games],
  [],
  { role: 'player' },         // additionalContext: merged beneath submission values for condition checks
);
// chessResult.changed -> true
// chessResult.errors -> undefined
// chessResult.updated -> { gameId: 'chess', rated: true, timeControl: 'blitz' }

// 2. Model context (<key>Model), defaults, exempt fields, and multi-option errors
const pokerResult = validateFormSubmission(
  {
    gameId: 'poker',
    variant: 'stud',          // not in ['holdem', 'omaha']
    note: 'final table',
  },
  [games],
  ['note'],                   // exemptFields: skip validation and keep in updated
);
// pokerResult.changed -> true
// pokerResult.updated -> { gameId: 'poker', tableSeats: 6, note: 'final table' }
// pokerResult.errors -> [{
//   field: 'variant',
//   message: 'Invalid value for field "Poker Variant"',
//   value: 'stud',
//   expectedValue: ['holdem', 'omaha'],
// }]
```

- **Output keys:** `updated` retains only schema keys, model keys (unwrapping any `{ id }` object back to its string ID), and `exemptFields`.
- **Option handling and defaults:** When a submitted value is not in `field.options`, zero visible options removes the key silently, one visible option auto-selects it, and two or more visible options removes the key and reports an error with `expectedValue`. When a submitted option exists but its `conditions` fail, the validator substitutes the first visible option or reports an error if none qualify. Missing visible fields receive `defaultValue` or their sole visible option.
- **Model keys and errors:** A missing model key defaults to the first record's `id` (applied after element checks on that call). Invalid model IDs and keys where multiple field definitions match simultaneously return entries in `result.errors`.

## Render in React

Import the React renderer from `@inixiative/conditional-form/react`. `DynamicForm` passes the schema, values, condition context (including `<key>Model` when `models` is provided), and component map to `DynamicForm.Models` and `DynamicForm.Options`.

```tsx
import { useState, type InputHTMLAttributes } from 'react';
import { type FormSubmissionData } from '@inixiative/conditional-form';
import { DynamicForm } from '@inixiative/conditional-form/react';

// mark generated selector options visible before rendering
schema.fields.gameId[0].options?.forEach((option) => { option.conditions = true; });

const modelGroups = [games];
const hostContext = { role: 'host' };

const MatchInput = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} className="match-input" />
);

export function MatchForm() {
  const [values, setValues] = useState<FormSubmissionData>({ gameId: 'chess', rated: true });

  return (
    <DynamicForm
      schema={schema}
      models={modelGroups}
      values={values}
      onChange={setValues}
      context={hostContext}
      components={{ Input: MatchInput }} // used by Poker's Table Seats number input
    >
      <DynamicForm.Models />
      <DynamicForm.Options />
    </DynamicForm>
  );
}
```

- **Compound sections:** `DynamicForm.Models` renders fields where `isModel` is `true`; `DynamicForm.Options` renders every remaining field in `schema.order` (placing any custom `children` above schema fields).
- **Condition evaluation and cleanup:** `useFieldState` re-checks field and option conditions whenever the form context changes. When a field becomes hidden, the per-field component `FieldRenderer` removes its key from `values`; when it becomes visible without a value, `FieldRenderer` applies `defaultValue`.
- **Component overrides:** Passing `components` merges over `defaultShadcnComponents` (`Input`, `Textarea`, `Label`, `FormItem`, `FormMessage`, `FormDescription`, `Select`, `SelectContent`, `SelectItem`, `SelectTrigger`, `SelectValue`, `RadioGroup`, `RadioGroupItem`, `Checkbox`, `Switch`, `Slider`). The built-in defaults render plain HTML inputs with shadcn class names.
- **Supported visualizations:** The visualization switch `VisualizationField` renders `text`, `email`, `url`, `tel`, `password`, `textarea`, `number`, `select` (`selectSingle`), `selectMulti`, `radio`, `checkbox` (single toggle or option group), `switch`, `date`, `time` (renders date-and-time), `datetime`, `slider` (`range`), `color`, and `hidden`. Any other string logs a warning and falls back to a text input.

### Headless state with `useDynamicForm`

Call `useDynamicForm({ schema, initialValues?, context?, models?, onChange? })` when you want form state and condition helpers without `DynamicForm`. It returns `{ values, setValue, setValues, getFieldDependencies, isFieldVisible, getVisibleOptions, reset }`:

```tsx
import { useDynamicForm } from '@inixiative/conditional-form/react';

export function HeadlessControls() {
  const { values, setValue, setValues, getFieldDependencies, isFieldVisible, getVisibleOptions, reset } =
    useDynamicForm({
      schema,
      models: modelGroups,
      initialValues: { gameId: 'poker' },
      context: hostContext,
    });

  // isFieldVisible('rebuyAllowed') -> false until values.variant === 'holdem'
  // getVisibleOptions('variant').map((option) => option.value) -> ['holdem', 'omaha']
  // [...getFieldDependencies('rebuyAllowed')] -> ['variant', 'gameId']
  return (
    <div>
      <button type="button" onClick={() => setValue('variant', 'holdem')}>Hold'em</button>
      <button type="button" onClick={() => setValues({ gameId: 'chess', rated: true })}>Chess</button>
      <button type="button" onClick={reset}>Reset</button>
      <span>{values.gameId}: {getVisibleOptions('variant').length} variants, {getFieldDependencies('rebuyAllowed').size} deps, rebuy={String(isFieldVisible('rebuyAllowed'))}</span>
    </div>
  );
}
```

## Exports

### `@inixiative/conditional-form`

The root entry exports core schema and validation functions, model and schema types, and re-exports everything from `@inixiative/conditional-form/react`.

| Export | Kind | Description |
| --- | --- | --- |
| `generateForm` | Function | Builds a `GeneratedFormSchema` (`order` and `fields`) from `ModelGroup[]`. |
| `validateFormSubmission` | Function | Validates, cleans, and auto-fills a submission against `ModelGroup[]`. |
| `ModelGroup`, `ModelWithElements`, `ResourceFormElementWithElement`, `FormGeneratorInput` | Types | Input model group and record-element wrapper types. |
| `FormElement`, `FormElementOption`, `ResourceFormElement`, `FormElementVisualizationType` | Types | Element and option interfaces matching the reference Prisma models in [db/prisma/](https://github.com/inixiative/conditional-form/tree/main/db/prisma). |
| `GeneratedFormSchema`, `FormField`, `FormFieldOption`, `FormSubmissionData` | Types | Output schema and submission record types. |
| `ValidationResult`, `ValidationError` | Types | Return shape and error entries from `validateFormSubmission`. |

### `@inixiative/conditional-form/react`

| Export | Kind | Description |
| --- | --- | --- |
| `DynamicForm` | Component | Form context provider with `DynamicForm.Models` and `DynamicForm.Options`. |
| `FieldRenderer`, `VisualizationField` | Components | Per-field condition evaluator and visualization switch component. |
| `TextField`, `TextareaField`, `NumberField`, `SelectField`, `RadioField`, `CheckboxField`, `SwitchField`, `DateField`, `SliderField`, `ColorField`, `HiddenField` | Components | Individual visualization widgets (each with a `*Props` type; `SelectField`, `RadioField`, and `CheckboxField` also export `SelectOption`, `RadioOption`, and `CheckboxOption`). |
| `useDynamicForm`, `useFieldState` | Hooks | Form state hook and field visibility/options hook. |
| `extractDependencies`, `getDependencyValues` | Functions | Extracts referenced field paths from `@inixiative/json-rules` conditions and reads their values. |
| `defaultShadcnComponents`, `VISUALIZATION_COMPONENTS` | Objects | Default widget map, and a lookup from visualization key to component name string (for example `time: 'DateField'`). |
| `sampleModels`, `sampleFormSchema`, `sampleFormValues` | Data | Built-in game and template fixture data. |

## Known limits in v0.1.0

- **Option-only validation:** `validateFormSubmission` checks model IDs and discrete `options` membership; it does not enforce `config` properties (`required`, `min`, `max`, `rows`) on free-form fields.
- **`FormElementVisualizationType` has no runtime value:** The source exports it with `export type *`, so `dist/index.js` has no such export, but the published `.d.ts` still declares it as an enum. Importing `FormElementVisualizationType.switch` typechecks and then fails at runtime; write string literals such as `'switch'`.
- **Dotted keys and defaults:** A dotted key stays literal only when the submission already contains it. When `validateFormSubmission` fills a default for a missing dotted key, lodash `set` writes it as a nested path instead of a top-level literal key.
- **Visualization enum gaps:** `FormElementVisualizationType` declares `constant`, `multiSelect`, `buttonGroup`, `multiButtonGroup`, `datePicker`, `timePicker`, `dateTimePicker`, `colorPicker`, `filePicker`, and `custom`, none of which `VisualizationField` handles (they warn and render as text inputs).
- **Database metadata on typed models:** Typing a group as `ModelGroup<MyRecord>` requires every Prisma column from `src/types/models.ts` (including a required `options` array) and an enum cast on `visualization`; omit the type argument (`ModelGroup`, which defaults records to `any`), as in the snippets above.
- **Outdated React interface exports:** `ComponentProps`, `DynamicFormProps`, `FieldRendererProps`, and `UseDynamicFormReturn` are exported from both entry points, but come from `src/react/types.ts` rather than the component files: `DynamicFormProps` omits `context` and declares an unused `onSubmit`; `FieldRendererProps` expects `field`, `value`, and a per-value `onChange` instead of `fields`, `values`, and `context`, and types `components` as the narrower optional `ComponentProps`; and `UseDynamicFormReturn` declares `errors`, `handleSubmit`, and `visibleFields`, which `useDynamicForm` does not return. Use `React.ComponentProps<typeof DynamicForm>` or `ReturnType<typeof useDynamicForm>` instead.
- **Cross-field dependency extraction:** `extractDependencies` checks `value` strings starting with `$.`, which `@inixiative/json-rules` compares literally; it does not walk `@inixiative/json-rules` cross-field `path` references (for example `path: 'rated'`).

## Footprint

`v0.1.0` ships 3,282 lines (90.1 KB) of TypeScript and TSX across 36 files in `src/`, a 62.6 KB unminified ESM root bundle (`dist/index.js`), and a 53.4 KB React bundle (`dist/react.js`). The repository also has 977 lines (31.0 KB) of tests across 2 files (25 tests, 138 `expect()` calls), which are not published.

## Documentation

- [Visualization config reference (`docs/visualizations/README.md`)](./docs/visualizations/README.md): supported `visualization` keys and per-type `config` properties (`text`, `textarea`, `number`, `slider`).
- [React testing guide (`TESTING.md`)](./TESTING.md): Vite demo app setup (`test-react-app/`), Next.js/Vite notes, and common renderer issues.

## License

MIT
