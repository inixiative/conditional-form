# conditional-form — Agent Guide

Headless conditional forms on `@inixiative/json-rules`. It draws nothing and stores nothing. The
README says how to use it; this says how it is put together, and what Aron has ruled (2026-12-31).

## Order is the design

**A question reads only the ones above it.** That holds for any field that takes a condition: today
`conditions`, `required`, `reask`, and the `conditions` of its options. `validateOrder` refuses the
rest. A new field that takes a condition goes in `listConditions`, which every check reads.

- When a question must read one below it, change the order of the form. Don't sort the questions, and
  don't add an evaluation order: both were built and taken out.
- Loops can't happen, so nothing looks for them.
- Serving and displaying each go through the questions once, from the top.
- A form builder offers only the questions above, and after a reorder it shows which conditions broke.

## The life of a form

| Step | Who | What runs |
| --- | --- | --- |
| Build | an admin, in the browser | Not here yet. Checks the form as it is edited. |
| Save | the server | `validateForm(composeForm(form), { maps, relations })` |
| Serve | the server | `serveForm`: one person's form, as JSON |
| Fill in | that person, in the browser | `displayForm` on every change |
| Submit | the server | `serveForm` and `displayForm` again, on what was sent |

**Build is the admin's word**, and serve is the server's. One question's rule can read another's
answer, so check the whole list when any of them is saved.

`core/` has no React, and a folder for each part: `compose`, `validate`, `serve`, `display`. Compose
and validate stand by themselves, as building and saving need them without the rest.

## How a form is served

`serveForm` is a controller: one line per step, and the work is in the helpers of that step.

| Step | Where | What it does |
| --- | --- | --- |
| Compose | `compose/` | Reads `form` (your rows, by `conditionalForm.models`) or `questions` (a free form) into one list. Throws only on what it can't read. |
| Bind | `serve/bindForm.ts` | Fills in each `{ bind }` with `bindRule`, and throws on a missing one. |
| Validate | `validate/` | Every check on the form. Also called when a form is saved, before there are bindings. `validateContext` then checks the rows that were passed. |
| Prune | `serve/prune/` | Leaves out what this person can't get to, and writes in what is known. |

Prune settles what it can of each condition, and leaves the rest for the browser. Take "the
account is in California, and size is over 50". The server knows the region and not the size, so for
someone in California the browser gets "size is over 50", and for anyone else the question is left out.

What is **known** (`getKnown`) is the actor, the context, and the answers that are certain before anyone
types (`findKnownAnswer`):

- **The only option left** is the answer.
- **A default that is never asked again** is the answer.
- **A question this person can never see** has no answer. One that is hidden by an answer still to come
  isn't certain, so the browser decides.

Whatever else a condition reads and isn't there is known to be empty. What is known grows down the form,
as a certain answer can settle the questions below it.

**Earlier answers are not known**, as the person can still change them. `serveForm` never gets them. They
are the `draft` of `displayForm`, which works the form out again on every change.

Prune settles a condition in four steps:

1. **`resolveByModel`** turns a test of the row that answers a question into one of the answer:
   `context:Template.isPro` becomes `templateId in ['t1']`. A question's `model` says whose rows its
   options are, and an option and its row have the same `id`. It tries each option this person can have,
   so the test can't wait for another answer, and `validateQuestionModels` refuses one that does. No row reaches the browser.
   `resolveByRow` does it for a question that takes one answer, `resolveByRows` for one that takes several.
2. **`resolveByKnown`** settles the tests of what is known. It reads the condition as a whole, so a test
   behind an `if` that doesn't hold is never run. A test of two answers stays while one is still to come.
3. **`resolveByOptions`** settles a test that comes out the same whichever of the options left is the answer. So a
   question that waits for a removed option goes too, and a rule that lists it no longer names it.
4. `preResolve` with nothing more known puts together what is left.

A condition reads three sources: the answers above, `actor:Model.field` and `context:Model.field`. A
binding is not a fourth. It only fills in the value a test compares with.

## How a form is displayed

`displayForm` goes down the served form once. It runs in the browser on every change, and on the server
at submit. `displayQuestion` works out one question against the answers above it:

1. Its `conditions` don't hold: it is hidden and has no answer. What was entered stays in the draft.
2. `resolveAnswer` finds the answer in the draft, or in the default. `resolveOptionAnswer` takes what was
   entered, of the options offered now. The only option left is the answer, and none left hides the
   question. `resolveInputAnswer`, for a question without options, takes what was entered, if it is of
   the right type.
3. A question with a default is drawn only while `reask` holds, or when its default isn't offered now.
   Until then the default is the answer, whatever the page sends. It also stands in for an answer that isn't
   offered now, until it is offered again. What the person cleared or mistyped stays that way.
4. An answer joins `data`, which the questions below read and which is what to send.

`draft` and `data` have one shape: each answer sits where its key says. So what a page sends, or what
was saved, is a draft as it is.

## Rules

- **Use json-rules.** Never walk a condition by hand or work a test out here: `listFields`,
  `bindRule`, `preResolve`, `check` and `validateRuleInLens` do it. What is missing goes into json-rules.
  To look at or change each test of a condition, use `mapTests`.
- **`true` and `false` are conditions.** `conditions`, `required` and `reask` each take either, or a
  rule. Never add a flag beside one, and never treat a rule that came out `false` as anything but
  `false`: serving turns rules into booleans wherever it can.
- **The browser gets questions only**: no actor, no context, no bindings.
- **What the page sends is a draft.** The server makes the form again and works it out itself.
- **One file, one concern, one named export.** Validators throw.
- **As few names as possible**, and the ones that are here: form, formQuestion, question, option.
- Code goes in `core/shared/` only when more than one part uses it.

Check with `bun run check`.
