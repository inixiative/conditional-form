# Testing the React Components

## Quick Start

### 1. Using the demo app

`test-react-app/` is a Vite app that installs this package from `file:../` and has one page per scenario (basic, complex, field types, validation, defaults, dynamic options).

```bash
bun install && bun run build   # the demo imports the built package
cd test-react-app
bun install
bun run dev
```

The unit tests for the core generator and validator run with `bun test` from the repo root.

### 2. Using a React App

Create a new React app and import the components:

```tsx
import { useState } from 'react';
import { DynamicForm } from '@inixiative/conditional-form/react';

function App() {
  const [values, setValues] = useState({});
  
  // `components` is optional: anything you pass is merged over defaultShadcnComponents
  return (
    <DynamicForm
      schema={yourSchema}
      values={values}
      onChange={setValues}
    >
      <DynamicForm.Models />
      <DynamicForm.Options />
    </DynamicForm>
  );
}
```

## Testing Different Scenarios

### Basic Test
```tsx
// Minimal schema to test basic functionality
const schema = {
  order: ['model', 'option'],
  fields: {
    model: [{
      label: 'Select Model',
      visualization: 'radio',
      conditions: true,
      disabled: false,
      locked: false,
      isModel: true,
      options: [
        { id: '1', label: 'Option A', value: 'a', conditions: true },
        { id: '2', label: 'Option B', value: 'b', conditions: true }
      ]
    }],
    option: [{
      label: 'Dependent Field',
      visualization: 'text',
      conditions: { field: 'model', operator: 'equals', value: 'a' },
      disabled: false,
      locked: false
    }]
  }
};
```

### Testing Conditions
```tsx
// Test that fields appear/disappear based on conditions
const [values, setValues] = useState({ gameId: 'chess' });

// Change gameId and verify dependent fields update
setValues({ gameId: 'poker' });
```

### Testing Custom Components
```tsx
// Override some default components; the rest come from defaultShadcnComponents
const customComponents = {
  Input: MyCustomInput,
  Select: MyCustomSelect
};

<DynamicForm
  schema={schema}
  values={values}
  onChange={onChange}
  components={customComponents}
/>
```

### Testing Validation
```tsx
import { validateFormSubmission } from '@inixiative/conditional-form';

const result = validateFormSubmission(values, models);
if (result.errors) {
  console.log('Validation errors:', result.errors);
}
```

## Integration with Existing Projects

### Next.js
```tsx
// pages/form-test.tsx
import dynamic from 'next/dynamic';

const DynamicForm = dynamic(
  () => import('@inixiative/conditional-form/react').then(mod => mod.DynamicForm),
  { ssr: false }
);
```

### Vite
```tsx
// vite.config.ts
export default {
  optimizeDeps: {
    include: ['@inixiative/conditional-form']
  }
};
```

### Create React App
```tsx
import { DynamicForm } from '@inixiative/conditional-form/react';
// Works out of the box
```

## Debugging

### Enable Console Logging
```tsx
// useFieldState logs a console warning when a condition throws, when several
// definitions match one key, and VisualizationField warns on an unknown visualization
```

### Inspect Field Dependencies
```tsx
import { extractDependencies } from '@inixiative/conditional-form/react';

const deps = extractDependencies(field.conditions);
console.log(`Field depends on:`, Array.from(deps));
```

### Performance Monitoring
```tsx
// Use React DevTools Profiler to check re-renders
// Fields should only re-render when their dependencies change
```

## Common Issues

1. **Fields not showing**: Check condition syntax and ensure json-rules operators are correct. A condition that throws hides the field or option; `conditions: undefined` throws, so give every field and option a condition (`true` for always).
2. **`DynamicForm.Models` shows no choices for a `generateForm` schema**: `generateForm` builds model-selector options with `conditions: undefined`, which hides every option in the renderer. Set each model-selector option's `conditions` to `true` before rendering, or render the model fields yourself.
3. **Components not styled**: The default components render plain elements with shadcn-style class names; bring your own CSS (the demo uses `test-react-app/src/shadcn-defaults.css`) or pass your own components.
4. **Type errors**: The package's tsconfig uses `"jsx": "react-jsx"`; use the same in your project