# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** It draws nothing and stores nothing. MIT licensed.

A form is a list of questions in order, and **a question reads only the ones above it**. There are two ways to make one, and both give you the same list:

- **`composeForm`** takes a form you store.
- **`composeFreeForm`** takes questions you already have.

## A stored form

| Part | What it is | What it holds |
| --- | --- | --- |
| `form` | the bucket | `formQuestions` |
| `formQuestion` | a question on this form | `id`, `question`, `position`, `conditions`, `required`, `default`, `reask` |
| `question` | what is asked, on any form | `id`, `key`, `type`, `input`, `label`, `description`, `model`, `writeInFor`, `conditions`, `options` |
| `option` | what a question can be answered with | `id`, `value`, `label`, `description`, `position`, `conditions` |

```ts
import { composeForm } from '@inixiative/conditional-form';

const form = await prisma.form.findUniqueOrThrow({
  where: { id },
  include: { formQuestions: { include: { question: { include: { options: true } } } } },
});

const questions = composeForm(form);
```

- **`conditions`** say when something is shown. Those on the question and on the form question must both hold.
- **Every `id` is optional.** A composed question has its own `id`, and `formQuestionId` for its row on this form.
- **`required`** is a condition too; `true` means always.
- **`default`** is an answer the form fills in, so the question isn't shown.
- **`reask`** asks the question even though it has a default: `true` for always, or a condition. While it doesn't hold, the default is the answer.
- **An empty column counts as absent**, and a column the library doesn't know stays behind.
- **Load the options too.** Without them, a question reads as one that has none.

### When your models look different

Say so once, when your app starts. Our name comes first, then yours. Leave out what is the same.

```ts
import { engineGlobals } from '@inixiative/globals';

engineGlobals.set('conditionalForm.models', {
  form: { columns: { formQuestions: 'fields' } },
  formQuestion: { columns: { question: 'definition', position: 'sortOrder' } },
  question: {
    columns: { type: 'kind', input: 'kind', options: 'settings.choices' },
    types: { String: ['shortText', 'dropdown'], 'String[]': 'multiDropdown' },
    inputs: { text: 'shortText', select: 'dropdown', multiSelect: 'multiDropdown' },
  },
  option: { columns: { label: 'name' } },
});
```

- **A column you name must be on the row**, even if it is empty, so a renamed one is noticed. An option may leave it out, and so may a Json column a path goes into: check the spelling after the first dot, as a wrong one reads as empty.
- **A dot** goes into a related row or a Json column.
- **Options** can be rows, or a list on the question: objects, plain text or numbers.

## A free form

```ts
import { composeFreeForm } from '@inixiative/conditional-form';

const questions = composeFreeForm([
  {
    key: 'department',
    type: 'String',
    input: 'select',
    label: 'Department',
    required: true,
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
- **An option answers with its `id`**, or with its `value` when it has none. Conditions compare with that, and it must be of the question's type: with text ids the question is a `String`, even when the values are numbers.
- **`required`, `default` and `reask`** work here too.

## Let someone write their own

A write-in is a question of its own, with its own key and its own answer. `writeInFor` says which option it goes with:

```ts
composeFreeForm([
  {
    key: 'source',
    type: 'String[]',
    input: 'checkboxes',
    label: 'How did you hear about us?',
    options: ['Friend', { value: 'event', label: 'Event' }, { value: 'other', label: 'Other' }],
  },
  {
    key: 'sourceEvent',
    type: 'String',
    input: 'text',
    label: 'Which event?',
    required: true,
    writeInFor: { question: 'source', option: 'event' },
  },
  {
    key: 'sourceOther',
    type: 'String',
    input: 'text',
    label: 'Tell us more',
    required: true,
    writeInFor: { question: 'source', option: 'other' },
  },
]);
```

With both chosen, the answers are `{ source: ['event', 'other'], sourceEvent: 'Spring fair', sourceOther: 'A podcast' }`.

- **It is asked only while its option is the answer, or one of them.** That is added to its own `conditions`, so you don't write it. It can be of any type, and it goes below the question it is for.
- **`option`** is what the option answers: its `id`, or its `value` when it has none.
- **To draw it under its option**, read `writeInFor` on the displayed question. When the question it is for isn't `shown`, as its answer is a default or the only option left, draw the write-in by itself.
- **In a stored form**, the column can hold just the `id` of the option, as an option belongs to one question: `question: { columns: { writeInFor: 'writeInForOptionId' } }`. One kept in Json can hold `{ question, option }`.

## Serve one person's form

```ts
const served = serveForm({
  form, // as you store it, or `questions` for a free form
  actor: { model: 'User', record: user },
  context: { Account: account },
  bindings: { regions: ['CA', 'NV'] },
});
```

A condition can read three things:

| Written as | Reads |
| --- | --- |
| `rounds` | The answer to a question above |
| `actor:User.role` | Who fills the form in |
| `context:Account.region` | Where the form is shown, or anything else you pass, by model |
| `context:Template.isPro` | The row of the answer, in a question whose options are your templates |

`{ bind: 'regions' }` in place of a `value` takes it from `bindings`, as in `check()` of [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).

What those decide is worked out on the server, and only questions are sent. So one question can ask for something else in each region:

```ts
{
  any: [
    { all: [{ field: 'context:Account.region', operator: 'equals', value: 'CA' },
            { field: 'employees', operator: 'greaterThan', value: 50 }] },
    { all: [{ field: 'context:Account.region', operator: 'equals', value: 'NY' },
            { field: 'employees', operator: 'greaterThan', value: 100 }] },
  ],
}
// in California the browser gets: { field: 'employees', operator: 'greaterThan', value: 50 }
```

- **Everything that can't be reached is left out**: a question or option this person can't have, and whatever waits for it. A question that waits for a removed option goes too, and so does a write-in for one. What only a mix of conditions rules out can stay in the form, and never shows.
- **The actor and the context are not sent.** A single value of theirs is, when an answer is compared with it. Comparing with a whole record is refused: name a field of it. So is a test with theirs on the left and an answer on the right: put the answer in `field`.
- **A missing actor or context reads as no value**, as in `check()`. So `actor:User.role notEquals admin` is true when there is no actor: add an `exists` test to ask for one.
- **A missing binding is refused**, even in a question this person can't have. Mark it `bindOptional: true` to let it be missing.
- **A default that isn't asked again, or the only option left, is an answer already**, so what it rules out is left out too. The answer itself does reach the browser.
- **A question this form doesn't ask is unanswered.** A condition can read it, so one question can be used in forms that ask different things.

It takes four steps, each in its own place: compose, bind, validate, prune.

### Ask about the row of an answer

When the options of a question are rows of yours, name their `model` on the question, and pass the rows in the context. An option and its row have the same `id`.

```ts
const templateId = {
  key: 'templateId', type: 'String', input: 'select', label: 'Template',
  model: 'Template',
  options: templates.map(({ id, name }) => ({ id, label: name })),
};

serveForm({ questions: [templateId, ...], actor, context: { Template: templates } });
```

The questions below can then read the row:

```ts
{ field: 'context:Template.isPro', operator: 'equals', value: true }
{ field: 'context:Template.teamId', operator: 'equals', path: 'actor:User.teamId' }
```

With several answers, say how many of them, with an `arrayOperator`:

```ts
{ field: 'context:Template', arrayOperator: 'all',
  condition: { field: 'isPro', operator: 'equals', value: true } }
```

- **No row is sent.** The server tries each option, and the browser gets `{ field: 'templateId', operator: 'in', value: ['t1', 't3'] }`.
- **Compare the row with a value, the actor or the context**, not with another answer: that is refused.
- **One question for each model.** For two whose options are templates, pass the rows under a second name, such as `BackupTemplate`.
- **An option without a row**, such as one with a write-in, reads as a row with nothing in it. Without an answer there is no row.
- **Without `model` on the question**, `context:Template.isPro` reads a list of rows as if it were one, and finds nothing. A lens refuses that when the form is saved: see below.

## Check a form when it is saved

Write a lens over a form, as [`@inixiative/json-rules`](https://github.com/inixiative/json-rules) has them. It says what conditions can read. One is enough for every form, stored or not.

```ts
// One row that you pass to serveForm, so there is nothing to join on.
const supplied = (fieldMap: string, model: string): Bridge => ({
  endpoints: [{ fieldMap: 'form', model: 'Form' }, { fieldMap, model }],
  cardinality: 'oneToOne',
});

const formLens = (questions: readonly ComposedQuestion[]): LensNarrowing => {
  const form = questionsToModel(questions);
  return {
    parent: createLens({
      maps: { form: form.map, actor: prismaMap, context: prismaMap },
      bridges: [...form.bridges, supplied('actor', 'User'), supplied('context', 'Account')],
      mapName: 'form',
      model: 'Form',
    }),
    root: {
      relations: {
        ...form.relations,
        'actor:User': { omits: ['password'], relations: { team: {} } },
        'context:Account': {},
      },
    },
    mapDefaults: { context: { models: { Template: { omits: ['cost'] } } } },
  };
};

validateForm(composeForm(form), formLens);
```

`questionsToModel` gives the part that the questions decide:

- **`map`** has the model `Form`, with the answers as columns of their types. What an answer can be is its options.
- **`bridges`** join the rows of an answer on its ids: `templateId` with the `id` of `Template`. One answer reads one row, and several read a list.
- **`relations`** turn those on.

The rest is yours. Turn on the related rows you load with `relations`, and keep fields out with `omits`. For the rows of an answer do that in `mapDefaults`, as not every form asks for them. When you pass rows under a second name, such as `BackupTemplate`, add that name to the map.

A condition is then refused when it reads:

- **A name that doesn't exist**: `context:Account.regoin`, a `model` that isn't in the map, or a related row you don't load.
- **A value that can't be right**: a role or an option that doesn't exist, or text for a number. One that comes from a binding isn't checked, nor whether a number is one of the options.
- **Several rows as one**, or one as several: with several answers it needs an `arrayOperator`.
- **Rows that no question has as its options.** Read them from a row you pass: `context:Account.templates`.

A misspelled answer is not refused, as a condition can read a question this form doesn't ask.

For a question with options, write the whole option: a test of part of one, such as `startsWith`, is refused. Use `in` with the ones you mean.

It needs no bindings. `serveForm` runs it too, without the lens, and in both places it refuses:

- **A question that reads itself or one below it**, in any of its conditions or its options'. Put the question that decides first. This is also why a form can't loop.
- **Two questions with one key**, or a key inside another's.
- **A condition on what is only around a question**: `configuration`, where the question is `configuration.rounds`.
- **A test of an answer's row that also reads another answer.** With several answers it needs an `arrayOperator`, and with one it can't have one.
- **A question that is wrong by itself**: no label, a type or an input that doesn't exist, an option or a default of another type.

## Display it

```ts
const { questions, data, issues, valid } = displayForm({ form: served, draft });
```

Call it on every change. **`draft`** is what was entered, hidden questions included. Draw the questions whose `status` is `shown`, with the `options` each one has now. **`data`** is what to send. `answerOf(option)` is what goes in the draft when an option is chosen.

**`draft` and `data` have one shape**: each answer sits where its key says, so `configuration.rounds` is `{ configuration: { rounds: 5 } }`. What you saved can be the next draft as it is.

| Case | Result |
| --- | --- |
| A question hides | Its answer stays in the draft and is not sent. It is back when the question is. |
| One option left, of a question that takes one answer | Not drawn, and that option is sent (`status: 'automatic'`). |
| A `default` | Not drawn, and the default is sent, whatever the page sends (`status: 'automatic'`). |
| A `default` while its `reask` holds | Drawn, filled in with the default, and what is entered is sent. Sent as `null` if it was cleared. |
| A `default` that isn't offered now | Not used: the question is asked. |
| No options left | Hidden, and nothing is sent. |
| One option left, of a question that takes several | Shown: ticking it is still a yes or no. |
| An answer that is no longer offered | The default is the answer, or nothing without one. The answer returns if the option does. |
| `Boolean` | When required, it must be true. |
| A range with one end, or the wrong way round | Not sent, and reported as `invalidRange`. |
| A test that an answer breaks, such as one of a date that reads text | That test fails. The rest of the condition still counts. |

**On submit**, the server does the same two steps again. What the page sent is only a draft.

```ts
const { data, valid } = displayForm({ form: serveForm({ form, actor, context }), draft: submitted });
```

### Writing conditions

- **To check a value against a range someone entered**: `{ field: 'seats', operator: 'between', path: 'players' }`.
- **To check an answer against a list of the context**: `{ field: 'country', operator: 'in', path: 'context:Organization.countries' }`.
- **Compare a `DateTime` with `dateOperator`**, never `operator`: the same moment can be written with different offsets.
- **A relative date** such as `{ ago: { days: 3 } }` reads the current time, or `now`.
- **An unanswered question is not equal to any value**, so `notEquals` is true for it. Two unanswered questions are equal to each other: add an `exists` test when you compare one with another.

## Types and inputs

`type` is what the answer is, by the names [`@inixiative/field-map`](https://github.com/inixiative/field-map) uses:

| Type | Answer |
| --- | --- |
| `String` | text |
| `Boolean` | `true` or `false` |
| `Int`, `Float` | number |
| `DateTime` | a date, or a date and time, as ISO text |
| any of these with `[]` | a list of them |

`input` is how it is entered. Your app draws each one: `text`, `textarea`, `email`, `number`, `slider`, `checkbox`, `toggle`, `radio`, `select`, `checkboxes`, `multiSelect`, `list`, `date`, `dateTime` and `range`.

**A range is two values of one type**, so its type is a list and its input is `range`: `Int[]` for `[3, 5]`. Conditions take the same pair in `between`.

`VALUE_TYPES` and `INPUTS` hold both lists, for a form builder to offer.
