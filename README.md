# @inixiative/conditional-form

> **Paused.** Not actively maintained and not recommended for use; it may be revived. One of the [inixiative](https://www.inixiative.com) projects; see [all of them](https://github.com/inixiative).

Generates and validates forms from model configurations, showing or hiding each field with an [`@inixiative/json-rules`](https://github.com/inixiative/json-rules) condition.

## Features

- **Dynamic Form Generation**: Generate form schemas from model configurations
- **Conditional Field Rendering**: Show/hide fields based on JSON rules
- **Validation**: removes values a field no longer allows and reports an error for each
- **Model-Based Structure**: Build forms around selectable models (products, templates, etc.)
- **TypeScript**: generic types for your models

## Installation

```bash
npm install @inixiative/conditional-form
# or
bun add @inixiative/conditional-form
```

## Quick Start

```typescript
import { generateForm, validateFormSubmission } from '@inixiative/conditional-form';
import type { ModelGroup } from '@inixiative/conditional-form';

// Define your models
const games: ModelGroup = {
  label: 'Game',
  key: 'gameId',
  records: [
    {
      id: 'game-1',
      name: 'Chess',
      elements: [
        {
          key: 'timeControl',
          formElement: {
            id: 'time-control',
            label: 'Time Control',
            visualization: 'select',
            conditions: true,
            options: [
              { id: 'blitz', label: 'Blitz (5 min)', value: 'blitz', conditions: true },
              { id: 'rapid', label: 'Rapid (15 min)', value: 'rapid', conditions: true },
              { id: 'classical', label: 'Classical (30 min)', value: 'classical', conditions: true }
            ]
          }
        }
      ]
    }
  ]
};

// Generate form schema
const formSchema = generateForm([games]);

// Validate a submission
const submission = {
  gameId: 'game-1',
  timeControl: 'blitz'
};

const result = validateFormSubmission(submission, [games]);
```

Every element and every option needs a `conditions` value. Use `true` for "always shown". `validateFormSubmission` passes it to json-rules `check`, and `check(undefined, ...)` throws.

The Quick Start trims the record types. The full `FormElement` and `FormElementOption` interfaces in `src/types/models.ts` also carry database fields such as `createdAt`, `order` and `formElementId`, so plain object literals like the one above need a cast in strict TypeScript.

## Core Concepts

### Model Groups

A ModelGroup represents a collection of selectable models (e.g., products, templates):

```typescript
interface ModelGroup<Model = any, TResource extends string = string> {
  label: string;  // Display name (e.g., "Game", "Template")
  key: string;    // Form field key (e.g., "gameId", "templateId")
  records: ModelWithElements<Model, TResource>[];  // Available options
}
```

### Form Elements

Form elements define the fields associated with each model:

```typescript
// The fields the generator and validator read (see src/types/models.ts for all of them)
interface FormElement {
  id: string;
  label: string;
  visualization: FormElementVisualizationType;
  conditions: any;           // json-rules condition; `true` means always shown
  options?: FormElementOption[];  // each option has its own `conditions`
  defaultValue?: any;
  defaultOptionId?: string;  // resolved to the option's value as the default
  helperText?: string;
  disabled: boolean;
  locked: boolean;
}
```

A record's `elements` pair a form key with a `FormElement`. When several selectable records define the same key, `generateForm` keeps one field definition per record and ANDs each definition's `conditions` with "this record is selected".

### Visualization Types

`visualization` is a string. The React renderer (`VisualizationField`) handles these values:
- `text`, `email`, `url`, `tel`, `password`: a text input of that type
- `textarea`, `number`
- `select` (or `selectSingle`), `selectMulti`, `radio`
- `checkbox` (a checkbox group when the field has options), `switch`
- `date`, `time`, `datetime` (`time` currently renders a date-and-time input)
- `slider` (or `range`), `color`, `hidden`

Any other value renders as a text input and logs a warning. That includes several members of the `FormElementVisualizationType` enum, such as `multiSelect`, `constant`, `datePicker` and `filePicker`.

### Conditional Logic

Fields can have conditions that determine when they're visible:

```typescript
// Show field only when gameId is 'chess'
conditions: {
  field: 'gameId',
  operator: 'equals',
  value: 'chess'
}

// Complex conditions
conditions: {
  all: [
    { field: 'gameId', operator: 'equals', value: 'chess' },
    { field: 'playerCount', operator: 'greaterThan', value: 2 }
  ]
}
```

## API Reference

### generateForm(models)

Generates a form schema from model definitions.

**Parameters:**
- `models`: Array of ModelGroup objects

**Returns:** `GeneratedFormSchema`
```typescript
{
  order: string[];  // Field display order
  fields: {
    [key: string]: FormField[];  // Fields grouped by key
  }
}
```

### validateFormSubmission(submission, models, exemptFields?, additionalContext?)

Validates and auto-corrects form submissions.

**Parameters:**
- `submission`: Form data to validate
- `models`: Same model definitions used for generation
- `exemptFields`: Optional array of field keys to skip validation
- `additionalContext`: Additional data for condition evaluation

**Returns:** `ValidationResult`
```typescript
{
  original: FormSubmissionData;  // Original submission
  updated: FormSubmissionData;   // Corrected submission
  changed: boolean;              // Whether corrections were made
  errors?: ValidationError[];    // Validation errors
}
```

## Validation Behavior

The validation system automatically handles several scenarios:

### Auto-Selection
- **Model selection**: A missing model key is set to the group's first record
- **Single Option**: When a value is missing or invalid and exactly one option is visible, that option is selected
- **Default Values**: A missing field takes its `defaultValue` (or the value of `defaultOptionId`)

### Error Handling
- **Hidden or unknown fields**: Removes values for keys that are not in the schema or whose conditions are not met, without an error
- **Invalid Values**: An invalid value is removed silently when no option is visible, replaced when one is, and removed with an error (carrying `expectedValue`) when several are
- **Options whose conditions fail**: A value whose option is no longer allowed is swapped for an allowed option where possible, otherwise it is reported
- **Invalid model id**: Reported as an error
- **Configuration error**: Reported when more than one definition for a key matches the current context

### Conditional Fields
- Fields are validated only when their conditions are met
- The condition context is `additionalContext`, then the submitted values, then `<key>Model` for each model group (the selected record object)
- `updated` keeps only schema keys, model keys and `exemptFields`

## Advanced Usage

### Array Fields

Field keys may use dotted array notation. The key is kept as a literal string, so the submission holds `{ 'tournaments.0.format': ... }`, not a nested array:

```typescript
{
  key: 'tournaments.0.format',
  formElement: {
    label: 'Tournament Format',
    // ...
  }
}
```

### Custom Context

Provide additional context for condition evaluation:

```typescript
const result = validateFormSubmission(
  submission,
  models,
  ['customField'],  // Exempt fields
  { userRole: 'admin' }  // Additional context
);
```

### Model Context Access

In conditions, you can access the selected record of each model group as `<key>Model`. For a group with `key: 'gameId'`, that is `gameIdModel`:

```typescript
// Access model properties in conditions
conditions: {
  field: 'gameIdModel.maxPlayers',
  operator: 'greaterThan',
  value: 4
}
```

## Examples

### Multi-Step Form

```typescript
const models = [
  {
    label: 'Product Category',
    key: 'categoryId',
    records: [/* categories */]
  },
  {
    label: 'Product',
    key: 'productId',
    records: [/* products with category-specific fields */]
  }
];

const schema = generateForm(models);
// Fields will automatically show/hide based on selected category
```

### Dynamic Configuration

```typescript
const activityTemplates: ModelGroup = {
  label: 'Activity Template',
  key: 'templateId',
  records: templates.map(template => ({
    ...template,
    elements: template.configFields.map(field => ({
      key: `config.${field.name}`,
      formElement: field
    }))
  }))
};
```

## License

MIT