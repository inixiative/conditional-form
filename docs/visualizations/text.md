# Text Visualization

Single-line text input field. `email`, `url`, `tel` and `password` render the same component with that input type and read the same config.

## Config Options

```typescript
config: {
  placeholder?: string;  // Placeholder text
  required?: boolean;    // Adds an asterisk to the label (not enforced)
}
```

The renderer passes only `placeholder` and `required` to the input. Length and pattern limits (`minLength`, `maxLength`, `pattern`) are not applied today, and `validateFormSubmission` only checks values against `options`.

## Examples

```json
{
  "label": "Full Name",
  "visualization": "text",
  "config": {
    "placeholder": "Enter your full name",
    "required": true
  }
}
```

```json
{
  "label": "Username",
  "visualization": "text",
  "config": {
    "placeholder": "alphanumeric only"
  }
}
```