# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** It does two things. **Build** turns a form definition into one person's form. **Display** takes that form and what they have entered, and works out which questions and options show, what is required, and which answers to send. It draws nothing and stores nothing. MIT licensed.

## Build

```ts
import { buildForm, type FormDefinition } from '@inixiative/conditional-form';

const definition: FormDefinition = {
  id: 'event',
  questions: [
    {
      key: 'categoryId',
      type: 'String',
      input: 'select',
      label: 'Category',
      requiredWhen: true,
      options: [
        { id: 'league', label: 'League' },
        { id: 'tournament', label: 'Tournament' },
      ],
    },
    { key: 'players', type: 'IntRange', input: 'numberRange', label: 'Players' },
    {
      key: 'configuration.rounds',
      type: 'Int',
      input: 'number',
      label: 'Rounds',
      showWhen: { field: 'categoryId', operator: 'equals', value: 'tournament' },
    },
  ],
};

const form = buildForm({ definition, context: { 'actor:User': user } });
```

- **`key`** is where the answer goes. Conditions read it by the same name.
- **`type`** is what the answer is, and **`input`** is how it is entered. The two must suit each other.
- **An option is picked by its `id`.** That is what the draft, the conditions and the answers hold, so renaming an option breaks nothing. An option without an `id` is picked by its `value`. `pickOf(option)` gives whichever it is. The pick must be of the question's `type`.
- **`showWhen`** goes on a question or on one option. **`requiredWhen`** goes on a question; `true` means always.
- **`other: true`** adds an option `other`, and a required text question at `<key>Other` for when it is picked.
- **Questions can be decided by later ones.** `buildForm` works out the order.
- **`context`** is what conditions read beside the answers, named by `map:Model`. Tests of it are replaced by their results before the form reaches a browser. Only a value that an answer is compared with stays in the form.

| Type | Answer | Inputs | Inputs with `options` |
| --- | --- | --- | --- |
| `String` | text | `text`, `textarea`, `email` | `radio`, `select` |
| `Int`, `Decimal` | number | `number`, `slider` | `radio`, `select` |
| `Boolean` | `true` or `false` | `checkbox`, `toggle` | |
| `Date` | `YYYY-MM-DD` | `date` | `radio`, `select` |
| `DateTime` | ISO with its offset | `dateTime` | `radio`, `select` |
| `String[]`, `Int[]` | a list | `tags` | `checkboxes`, `multiSelect` |
| `IntRange`, `DecimalRange` | `[start, end]` | `numberRange` | |
| `DateRange`, `DateTimeRange` | `[start, end]` | `dateRange`, `dateTimeRange` | |
| `Json` | any JSON | your own | |

Name an input of your own in the definition's `customInputs`, with the types it can enter: `{ currency: ['Decimal'] }`.

**A range includes both ends.** To check a value against a range someone entered:

```ts
{ field: 'seats', operator: 'between', path: 'players' }
```

Compare a `DateTime` with `dateOperator`, never `operator`: the same moment can be written with different offsets. A relative date such as `{ ago: { days: 3 } }` reads the current time, or `checkOptions.now`.

**An unanswered question is not equal to any value**, so `notEquals` is true for it. Two unanswered questions are equal to each other: add an `exists` test when you compare one with another.

**When a form is saved**, call `checkDefinition(definition, { lens })`. It throws a `FormDefinitionError` listing the problems: questions that decide each other, a condition on a question or an option that isn't there, types that can't be compared, and anything your lens doesn't allow a condition to read. `questionsToFieldMap` makes the answers' field map to build that lens from.

## Questions from your models

`modelsToQuestions` turns rows you have loaded into questions. You say which models there are and how they are joined.

```ts
const { questions, unreachable } = modelsToQuestions({
  config: {
    fieldMapSet,
    models: [
      { key: 'categoryId', type: 'String', input: 'select', label: 'Category', model: 'app:Category' },
      {
        key: 'templateId',
        type: 'String',
        input: 'select',
        label: 'Template',
        model: 'app:Template',
        dependsOn: ['category'],
      },
    ],
    questions: {
      model: 'app:Question',
      formJunction: 'app:FormQuestion',
      junction: { model: 'app:ResourceQuestion', axes: [{ field: 'resourceModel', fkMap }] },
    },
    options: {
      model: 'app:Option',
      formJunction: 'app:FormOption',
      junction: { model: 'app:ResourceOption', axes: [{ field: 'resourceModel', fkMap }] },
    },
  },
  data: { 'app:Category': categories, 'app:Template': templates /* and the rest */ },
});

const definition = { id: 'event', questions: [...questions, ...writtenByHand] };
```

- **`models`** each become a question whose options are the rows, picked by id. `dependsOn` names relations, or bridges: a template is offered when its category is picked.
- **`formJunction`** attaches questions and options to this form. Load one form's rows, in order. A row can replace the question's `description` and `requiredWhen`.
- **`junction`** attaches them to what is picked: these questions belong to that template. An axis is `{ field, fkMap }` (a foreign key per model), `{ field, id }` (one id column) or `{ relation }`. Everything one row points at must be picked. Any one row is enough.
- **Either junction can be left out.** Without both, every row is in the form.
- **`isAlwaysShown`** on a row means it needs no attachment.
- **`conditions`** on any row, a junction row included, must hold as well.
- **An option belongs to one question.**
- **`unreachable`** lists the rows that no answer can bring in.

Rows of questions need the columns `key`, `type`, `input` and `label`; rows of options need `label`. An option's `value` is carried along, for you to look up by the id that was picked. If yours are named differently, map them first, or write the questions by hand: the result is the same `FormQuestion`.

## Start from earlier answers

```ts
const draft = createDraft({ form, record, saved });
```

- **`record`** is what is already known, on a new form or when editing: `{ categoryId: 'league', configuration: { rounds: 5 } }`. Values from a database are converted, such as a `Date` to `YYYY-MM-DD`. Leave out what you don't want to prefill.
- **`saved`** is the draft of a form someone paused. It wins over `record`, and it includes the answers of questions that are hidden now. Store the draft for this, not `answers`.

An earlier answer that no longer fits is handled like any other entry: an option that is gone counts as unanswered.

## Display

```ts
const { questions, answers, issues, valid } = displayForm({ form, draft });
```

Call it on every change. The draft is never changed. `answersToRecord(answers)` puts each answer where its key says: `{ configuration: { rounds: 5 } }`.

In React, the hook calls it and adds the controls:

```tsx
import { type UpdateDraft, useConditionalForm } from '@inixiative/conditional-form/react';

const [value, setValue] = useState<FormDraft>(() => createDraft({ form, saved }));
const update = useCallback<UpdateDraft>((patch) => setValue((draft) => ({ ...draft, ...patch })), []);
const { questions, answers, valid } = useConditionalForm({ form, value, update });
```

You hold the draft: start it with `createDraft`. `update` gets one question's change to merge, and `{ commit: true }` when the edit is finished (a tick or a pick), for a store with undo. Each question has `type`, `input`, `shown`, `required`, `valid`, `issues`, `value`, `options`, `set` and `clear`. `entered` is what the draft holds, which you need to draw a range with one end filled in. Lists also have `toggle`. [`examples/Question.tsx`](examples/Question.tsx) is a renderer to copy.

## Rules it follows

| Case | Result |
| --- | --- |
| A question hides | Its answer stays in the draft and is not sent. It is back when the question is. |
| One option left, pick one | Hidden, and that option is sent (`status: 'automatic'`). |
| No options left | Hidden, and nothing is sent. |
| One option left, pick several | Shown: ticking it is still a yes or no. |
| A pick that is no longer offered | Counts as unanswered, and returns if the option does. |
| `Boolean` | Always true or false. When required, it must be true. |
| A range with one end | Not sent, and reported as `invalidRange`. |
| A condition that an answer breaks, such as text where it reads a date | Doesn't hold. |

## On submit

```ts
const form = buildForm({ definition, context });
const { answers, valid } = displayForm({ form, draft: submitted });
```

The server does the same two steps again. What the page sent is only a draft.

## Example

`bun run example` runs an event form whose questions come from rows. It shows the draft, the answers to send and what the server keeps, side by side.
