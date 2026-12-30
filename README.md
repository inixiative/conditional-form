# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** Give it a form and what the person has entered. It works out which questions and options show, what is required, and which answers to send. It draws nothing and stores nothing. MIT licensed.

## A form

```ts
import { compileForm } from '@inixiative/conditional-form';

const form = compileForm({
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
});
```

- **Kinds:** `boolean`, `text`, `number`, `date` (`YYYY-MM-DD`), `choice`, `multiChoice`.
- **`showWhen`** goes on a question or on one option. **`requiredWhen`** goes on a question; `true` means always.
- **Conditions read answers as rows**, `{ question: { id }, value }`, and must name the question with `equals` or `in`, alone or directly in the row condition's `all`. A `multiChoice` has one row per pick. Set `questionPath` when your rows carry the id elsewhere.
- **Questions can be decided by later ones.** `compileForm` works out the order. It throws a `FormDefinitionError` listing the problems: questions that decide each other, unknown or duplicate ids, invalid conditions.
- **`compileForm(form, { lens })`** also validates every condition in your lens. `formFieldMap` is the answers' field map to build it from.

## Rules it follows

| Case | Result |
| --- | --- |
| A question hides | Its answer stays in the draft and is not sent. It is back when the question is. |
| `choice` with one option left | Hidden, and that option is sent (`status: 'automatic'`). |
| `choice` or `multiChoice` with none left | Hidden, and nothing is sent. |
| `multiChoice` with one left | Shown: ticking it is still a yes or no. |
| A pick that is no longer offered | Counts as unanswered, and returns if the option does. |
| `boolean` | Always true or false. When required, it must be true. |

## On the server

```ts
const page = settleContext({ form, context }); // before sending the form to a browser
const { answers, valid } = resolveForm({ form, draft: submitted, context }); // on submit
```

`context` is what conditions read beside the answers, such as `{ 'actor:User': user }`. `settleContext` replaces every test of it with the result, so the page needs no context. It leaves out the questions and options those results rule out, and the questions that depend only on them. A question that depends on one ruled-out option still goes to the page. It throws where one test compares an answer with the context. On submit, resolve the full form: what the page sent is only a draft.
