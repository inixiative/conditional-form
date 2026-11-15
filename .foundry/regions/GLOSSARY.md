# conditional-form glossary

**Every term conditional-form's region Wardens use, alphabetical, each with the region that holds it.**

<!-- Generated with the region Warden docs by the region pipeline's assemble.py. A term defined by two regions appears once per region. -->

---

## A

**additionalContext**  
Extra data merged first into the condition context (e.g. userRole). *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**applicableField**  
The single FormField definition of a key whose conditions pass; first match wins with a warning if several do. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

## C

**CheckboxField**  
One checkbox, or a group when the field has options. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**components prop**  
Map of UI primitives passed to DynamicForm, merged over defaultShadcnComponents. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**conditions**  
Class and field: the json-rules condition on every element and option; true means always shown. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**config**  
FormElement object holding per-type options (placeholder, required, rows, min, max, step, showValue). *Region:* [Field visualization types](field-visualizations/knowledge.md)

**Configuration error**  
Reported when more than one definition for a key matches the current context. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**context prop**  
Extra data for condition evaluation, merged under values and <key>Model. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

## D

**default-components**  
Class: the injectable UI primitives (defaultShadcnComponents) and the components prop merged over them. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**defaultOptionId**  
FormElement field resolved to that option's value as the default. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**defaultShadcnComponents**  
Default primitive map (Input, Textarea, Label, FormItem, Select*, RadioGroup*, Checkbox, Switch, Slider) with shadcn class names. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**Dotted array keys**  
Literal keys like tournaments.0.format; the submission is not nested. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**dynamic-form**  
Class: rendering a GeneratedFormSchema in React with DynamicForm, FieldRenderer and the hooks. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**DynamicForm**  
Controlled React form renderer: schema, values, onChange, context, components, models, className. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**DynamicForm.Models**  
Section rendering the fields whose definitions have isModel (the model selectors). *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**DynamicForm.Options**  
Section rendering every non-model field in schema order, after any children. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

## E

**exemptFields**  
Keys validateFormSubmission skips and keeps in updated. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**extractDependencies**  
Collects the field keys a condition reads; pair with getDependencyValues. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## F

**FieldRenderer**  
Renders one field key; applies defaultValue when undefined and clears the value when the field is hidden. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**form-generation**  
Class: generateForm turning model groups into a GeneratedFormSchema. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**form-model**  
Class: the input a caller builds (ModelGroup, records, elements, FormElement, FormElementOption). *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**FormElement**  
One field definition: id, label, visualization, conditions, options, defaultValue, defaultOptionId, helperText, disabled, locked, config. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**FormElementOption**  
One selectable option: id, label, value and its own conditions. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**FormElementVisualizationType**  
Enum of visualization names; multiSelect, constant, datePicker, filePicker are not rendered and fall back to text. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**FormElementVisualizationType**  
Enum type of visualization names; several members (multiSelect, constant, datePicker, filePicker) render as text. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**FormField**  
A generated field definition; model selectors carry isModel: true. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## G

**GeneratedFormSchema**  
{order: string[], fields: {key: FormField[]}}; one FormField per defining record. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**GeneratedFormSchema**  
The {order, fields} object from generateForm that DynamicForm renders. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**generateForm**  
generateForm(models) returns GeneratedFormSchema {order, fields}; the only schema builder. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**getRecordLabel**  
Internal helper: option label from record label > name > title, else String(record). *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## H

**helperText**  
Text shown below the field. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**HiddenField**  
Keeps a value in the form without a visible input or label. *Region:* [Field visualization types](field-visualizations/knowledge.md)

## I

**isModel**  
Flag on model-selector FormFields; DynamicForm.Models renders these. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**isModel**  
FormField flag marking a model-selector field; decides Models vs Options section. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

## J

**json-rules check**  
@inixiative/json-rules evaluator every condition goes to; throws on undefined. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## K

**<key>Model**  
Condition-context entry holding the selected record of a group, e.g. gameIdModel for key gameId. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## M

**min / max / step**  
Number and slider range config; slider defaults 0, 100, 1. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**model-selector field**  
The field generated per ModelGroup: radio for 4 or fewer records, otherwise select, default the first record. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**ModelGroup**  
{label, key, records}: a selectable collection of records; key is the form field holding the selected record id. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**models prop**  
The ModelGroup array; lets DynamicForm put the selected record in context as <key>Model. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**ModelWithElements**  
A record of a ModelGroup carrying its own elements: [{key, formElement}]. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## P

**package-setup**  
Class: install, root vs /react entries, bun run build (tsup), bun test, the demo app. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**placeholder**  
Config text for text-like, textarea and number inputs. *Region:* [Field visualization types](field-visualizations/knowledge.md)

## R

**range**  
Alias of slider. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**required**  
Config flag that only adds an asterisk to the label; not enforced. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**rows**  
Textarea config, visible rows, default 3. *Region:* [Field visualization types](field-visualizations/knowledge.md)

## S

**sampleFormSchema**  
Example schema exported for trying the renderer; sampleModels and sampleFormValues go with it. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**selectMulti**  
Multiple choice from options; the enum's multiSelect is not handled. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**selectSingle**  
Alias of select. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**showValue**  
Slider config showing the value or option label, default true. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**SliderField**  
Range slider, continuous or snapping to option values. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**ssr: false**  
next/dynamic option for loading DynamicForm client-side only in Next.js. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**submission-validation**  
Class: validateFormSubmission checking and correcting submitted values. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

## T

**test-react-app**  
Vite demo installing the built package from file:../, one page per scenario. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**text fallback**  
Any unhandled visualization renders as a text input and logs a warning. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**TextField**  
Single-line input; also used for email, url, tel and password. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**tooltip**  
Shown as the label's title (hover text). *Region:* [Field visualization types](field-visualizations/knowledge.md)

## U

**useDynamicForm**  
Hook that holds form values itself and exposes setValue, setValues, isFieldVisible, getVisibleOptions, getFieldDependencies, reset. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**useDynamicFormContext**  
Internal hook reading DynamicForm's context; throws outside DynamicForm. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**useFieldState**  
Hook computing one key's applicableField, isVisible, visibleOptions and dependencies, memoized on dependency values; changes no values. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

## V

**validateFormSubmission**  
validateFormSubmission(submission, models, exemptFields?, additionalContext?) returns ValidationResult. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**ValidationError**  
One reported problem, may carry expectedValue. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**ValidationResult**  
{original, updated, changed, errors?}; updated keeps only schema, model and exempt keys. *Region:* [Form model, generation and validation](form-engine/knowledge.md)

**visibleOptions**  
A field's options whose conditions pass, with disabled evaluated from disabledConditions. *Region:* [Rendering forms in React](react-form-rendering/knowledge.md)

**visualization**  
FormElement string naming the field type VisualizationField renders. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**VISUALIZATION_COMPONENTS**  
Map from visualization string to field component name. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**VisualizationField**  
Renders one field by switching on visualization; unknown values render as text with a warning. *Region:* [Field visualization types](field-visualizations/knowledge.md)

**visualizations**  
Class: the visualization strings, their config, VisualizationField and the field components. *Region:* [Field visualization types](field-visualizations/knowledge.md)
