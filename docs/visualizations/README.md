# Form Visualization Types

This directory documents the config options of the visualization types that `VisualizationField` (the React renderer) reads. Only text, textarea, number and slider have their own page so far; the rest are listed below with what they read.

## Overview

Each visualization type reads its options from the `config` field of a FormElement. Any `visualization` value not listed here renders as a text input and logs a warning.

## Visualization Types

### Input Types
- [text](./text.md) - Single line text input
- [textarea](./textarea.md) - Multi-line text input
- [number](./number.md) - Numeric input
- `email`, `url`, `tel`, `password` - Text inputs of that HTML type; they read the same config as [text](./text.md)

### Selection Types
- `select` (alias `selectSingle`) - Dropdown, single choice from `options`
- `selectMulti` - Multiple choice from `options` (the enum's `multiSelect` is not handled and falls back to text)
- `radio` - Radio button group
- `checkbox` - One checkbox, or a checkbox group when the field has `options`
- `switch` - Toggle switch

### Advanced Types
- [slider](./slider.md) (alias `range`) - Range slider
- `date`, `datetime` - Date and date-and-time inputs
- `time` - Currently renders the same date-and-time input as `datetime`
- `color` - Color input

### Special Types
- `hidden` - Hidden input; no label

## Common Config Properties

Field-level properties, and the config options every visualization reads:

```typescript
{
  label: "Field Label",
  helperText: "Help text shown below the field",
  tooltip: "Shown as the label's title (hover text)",
  defaultValue: "Default value if not provided",
  disabled: false,
  locked: false,
  conditions: { /* JSON rules conditions */ },
  config: {
    // Visualization-specific options
    placeholder: "Placeholder text",  // text-like, textarea and number inputs
    required: true,  // adds an asterisk to the label; it is not enforced
    // ... other options
  }
}
```