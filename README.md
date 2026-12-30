# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** It draws nothing and stores nothing. MIT licensed.

There are two ways to make a form, and both give you the same list of questions with their options:

- **`composeForm`** takes a form you store.
- **`composeFreeForm`** takes questions you already have.

## A stored form

| Part | What it is | What it holds |
| --- | --- | --- |
| `form` | the bucket | `formQuestions` |
| `formQuestion` | a question on this form | `question`, `position`, `requiredWhen`, `presetValue`, and its own `description` and `conditions` |
| `question` | what is asked, on any form | `key`, `type`, `input`, `label`, `description`, `conditions`, `options` |
| `option` | what can be picked | `id`, `value`, `label`, `description`, `position`, `conditions` |

```ts
import { composeForm } from '@inixiative/conditional-form';

const form = await prisma.form.findUniqueOrThrow({
  where: { id },
  include: { formQuestions: { include: { question: { include: { options: true } } } } },
});

const questions = composeForm(form);
```

- **`conditions`** on the question and on the form question must both hold.
- **`description`** on the form question replaces the question's.
- **`presetValue`** answers the question for this form, without showing it.
- **An empty column counts as absent**, and a column the library doesn't know stays behind.

### When your models look different

Say so once, when your app starts. Leave out what goes by our name.

```ts
import { engineGlobals } from '@inixiative/globals';

engineGlobals.set('conditionalForm.models', {
  form: { columns: { formQuestions: 'fields' } },
  formQuestion: { columns: { question: 'definition', position: 'sortOrder' } },
  question: {
    columns: { type: 'kind', input: 'kind', options: 'settings.choices' },
    types: { picklist: 'String' },
    inputs: { picklist: 'select' },
  },
  option: { columns: { label: 'name' } },
});
```

- **A dot** goes into a related row or a Json column.
- **Options** can be rows, or a list on the question: objects, plain text or numbers.
- **`types` and `inputs`** turn your names into ours.

## A free form

```ts
import { composeFreeForm } from '@inixiative/conditional-form';

const questions = composeFreeForm([
  {
    key: 'department',
    type: 'String',
    input: 'select',
    label: 'Department',
    requiredWhen: true,
    options: ['Sales', 'People'],
  },
  {
    key: 'team',
    type: 'String',
    input: 'radio',
    label: 'Team',
    options: [
      { id: 'audit', label: 'Audit' },
      {
        id: 'payroll',
        label: 'Payroll',
        conditions: { field: 'department', operator: 'equals', value: 'People' },
      },
    ],
  },
]);
```

- **`key`** is where the answer goes, such as `configuration.rounds`. Conditions read it by the same name.
- **An option is picked by its `id`**, or by its `value` when it has none. Conditions compare with that.
- **`requiredWhen`** is a condition too; `true` means always.

## Types and inputs

`type` is what the answer is. `VALUE_TYPES` lists them:

| Type | Answer |
| --- | --- |
| `String` | text |
| `Int`, `Decimal` | number |
| `Boolean` | `true` or `false` |
| `Date` | `YYYY-MM-DD` |
| `DateTime` | ISO with its offset |
| `String[]`, `Int[]` | a list |
| `IntRange`, `DecimalRange`, `DateRange`, `DateTimeRange` | `[start, end]`, both included |
| `Json` | any JSON |

`input` is how it is entered. `INPUTS` lists them: `text`, `textarea`, `email`, `number`, `slider`, `checkbox`, `toggle`, `radio`, `select`, `checkboxes`, `multiSelect`, `tags`, `date`, `dateTime`, `numberRange`, `dateRange` and `dateTimeRange`. Your app draws each one.
