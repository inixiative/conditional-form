# Textarea Visualization

Multi-line text input field.

## Config Options

```typescript
config: {
  placeholder?: string;  // Placeholder text
  required?: boolean;    // Adds an asterisk to the label (not enforced)
  rows?: number;        // Number of visible rows (default: 3)
}
```

Length limits (`minLength`, `maxLength`) are not applied today.

## Examples

```json
{
  "label": "Description",
  "visualization": "textarea",
  "config": {
    "placeholder": "Enter a detailed description...",
    "rows": 6
  }
}
```

```json
{
  "label": "Comments",
  "visualization": "textarea",
  "config": {
    "required": false,
    "rows": 3
  }
}
```