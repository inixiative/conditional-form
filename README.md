# @inixiative/conditional-form

> One of the [inixiative](https://www.inixiative.com) building blocks. See [all the projects](https://github.com/inixiative).

**Headless conditional forms on [`@inixiative/json-rules`](https://github.com/inixiative/json-rules).** It draws nothing and stores nothing. MIT licensed.

## Questions and forms

A **question** and its **options** know nothing about any form. A **form** says which questions it asks, in what order, which of their options it offers, and what is different here.

```ts
import { composeForm, type Form, type Question } from '@inixiative/conditional-form';

const category: Question = {
  key: 'categoryId',
  type: 'String',
  input: 'select',
  label: 'Category',
  options: [
    { id: 'league', label: 'League' },
    { id: 'tournament', label: 'Tournament' },
  ],
};
const rounds: Question = {
  key: 'configuration.rounds',
  type: 'Int',
  input: 'number',
  label: 'Rounds',
  showWhen: { field: 'categoryId', operator: 'equals', value: 'tournament' },
};

const form: Form = {
  id: 'event',
  questions: [
    { question: category, requiredWhen: true },
    { question: rounds, description: 'At most nine' },
  ],
};

composeForm(form); // each question put together, in order
```

`buildForm` below calls `composeForm` for you.

- **`key`** is where the answer goes. Conditions read it by the same name.
- **`type`** is what the answer is, and **`input`** is how it is entered: any name your renderer knows.
- **An option is picked by its `id`**, or by its `value` when it has none. Conditions compare with that.
- **`showWhen`** goes on a question or an option, and again where a form uses it. Both must hold.
- **`requiredWhen`** belongs to the form; `true` means always.
- **A form that selects no options** offers all the question has.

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

## Load a form from a database

Four tables hold the same shape, and one query loads it.

```prisma
model Question {
  id          String  @id
  key         String
  type        String
  input       String
  label       String
  description String?
  showWhen    Json?
  options     QuestionOption[]
  forms       FormQuestion[]
}

model QuestionOption {
  id         String   @id
  questionId String
  position   Int
  label      String
  value      Json?
  showWhen   Json?
  question   Question @relation(fields: [questionId], references: [id])
  forms      FormOption[]
}

model FormQuestion {
  id           String   @id
  formId       String
  questionId   String
  position     Int
  description  String?
  showWhen     Json?
  requiredWhen Json?
  question     Question @relation(fields: [questionId], references: [id])
  options      FormOption[]
}

model FormOption {
  id             String         @id
  formQuestionId String
  optionId       String
  position       Int
  showWhen       Json?
  formQuestion   FormQuestion   @relation(fields: [formQuestionId], references: [id])
  option         QuestionOption @relation(fields: [optionId], references: [id])
}
```

```ts
const byPosition = { orderBy: { position: 'asc' } } as const;
const questions = await prisma.formQuestion.findMany({
  where: { formId },
  ...byPosition,
  include: {
    question: { include: { options: byPosition } },
    options: { ...byPosition, include: { option: true } },
  },
});

// The columns are plain text and Json, so TypeScript has to be told what they hold.
const form = { id: formId, questions } as unknown as Form;
```

An empty column counts as absent, and a column the library doesn't know stays behind. If yours are named differently, map the rows to a `Form` first.

## Build one person's form

```ts
const built = buildForm({ form, context: { 'actor:User': user, 'tenant:Organization': organization } });
```

**`context`** is what conditions can read beside the answers, named by `map:Model`:

```ts
{ field: 'tenant:Organization.tier', operator: 'equals', value: 'pro' }
```

- **Tests of the context are replaced by their results**, and what they rule out is left out of the form.
- **The browser gets only the context values that an answer is compared with.** A condition that would bring a whole record along is refused: name a field of it. So is a test inside a list (`arrayOperator`, `aggregate`) that reads the context by itself: put it outside the list.
- **Questions can be decided by later ones.** The order to work them out in comes with the form. Questions that decide each other are refused.
- **A question this form doesn't ask is unanswered.** A condition can read it, so one question can be used in forms that ask different things.
