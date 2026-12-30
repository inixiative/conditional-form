# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** It does two things. **Build** turns a form definition into one person's form. **Display** takes that form and what they have entered, and works out which questions and options show, what is required, and which answers to send. It draws nothing and stores nothing. MIT licensed.

## Build

```ts
import { buildForm, type FormDefinition } from '@inixiative/conditional-form';

const definition: FormDefinition = {
  id: 'signup',
  questions: [
    { questionId: 'company', kind: 'boolean', label: 'Signing up for a company' },
    {
      questionId: 'companyName',
      kind: 'text',
      label: 'Company name',
      requiredWhen: true,
      showWhen: {
        field: 'answers',
        arrayOperator: 'any',
        condition: {
          all: [
            { field: 'question.id', operator: 'equals', value: 'company' },
            { field: 'value', operator: 'equals', value: true },
          ],
        },
      },
    },
  ],
};

const form = buildForm({ definition, context: { 'actor:User': user } });
```

- **Kinds:** `boolean`, `text`, `number`, `date` (`YYYY-MM-DD`), `choice`, `multiChoice`.
- **`showWhen`** goes on a question or on one option. **`requiredWhen`** goes on a question; `true` means always.
- **Conditions read answers as rows**, `{ question: { id }, value }`, and must name the question with `equals` or `in`, alone or directly in the row condition's `all`. A `multiChoice` has one row per pick. Set `questionPath` when your rows carry the id elsewhere.
- **Questions can be decided by later ones.** `buildForm` works out the order.
- **`context`** is what conditions read beside the answers. Every test of it is replaced by its result, so the built form is safe to send to a browser. Questions and options those results rule out are left out, and so are questions that depend only on them. A question that depends on one ruled-out option is still in the form.

**When a form is saved**, call `checkDefinition(definition, { lens })`. It throws a `FormDefinitionError` listing the problems: questions that decide each other, unknown or duplicate ids, invalid conditions, and anything your lens doesn't allow a condition to read. `formFieldMap` is the answers' field map to build that lens from. One test can't compare an answer with the context. `buildForm` makes the same checks, without the lens.

## Display

```ts
const { questions, answers, valid } = displayForm({ form, draft });
```

Call it on every change. The draft is never changed.

In React, the hook does that and adds the controls:

```tsx
import { type UpdateDraft, useConditionalForm } from '@inixiative/conditional-form/react';

const [value, setValue] = useState<FormDraft>({});
const update = useCallback<UpdateDraft>((patch) => setValue((draft) => ({ ...draft, ...patch })), []);
const { questions, answers, valid } = useConditionalForm({ form, value, update });
```

You hold the draft. `update` gets one question's change to merge, and `{ commit: true }` when the edit is finished (a tick or a pick), for a store with undo. Each question has `kind`, `shown`, `required`, `valid`, `issues`, `value`, `set`, `clear`, and `options` for the two choice kinds. [`examples/Question.tsx`](examples/Question.tsx) is a renderer to copy.

## Rules it follows

| Case | Result |
| --- | --- |
| A question hides | Its answer stays in the draft and is not sent. It is back when the question is. |
| `choice` with one option left | Hidden, and that option is sent (`status: 'automatic'`). |
| `choice` or `multiChoice` with none left | Hidden, and nothing is sent. |
| `multiChoice` with one left | Shown: ticking it is still a yes or no. |
| A pick that is no longer offered | Counts as unanswered, and returns if the option does. |
| `boolean` | Always true or false. When required, it must be true. |

## On submit

```ts
const form = buildForm({ definition, context });
const { answers, valid } = displayForm({ form, draft: submitted });
```

The server does the same two steps again. What the page sent is only a draft.

## Example

`bun run example` runs a shipping form that shows the draft, the answers to send and what the server keeps, side by side.
