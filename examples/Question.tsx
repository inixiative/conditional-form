import { type OptionValue, pickOf } from '../src';
import type { EditableQuestion } from '../src/react';
import { RangeInputs } from './RangeInputs';

/** Draws the inputs this example uses. Add a case for each of yours. */
const Control = ({ question }: { question: EditableQuestion }) => {
  const { key: id, input, options = [], entered, clear } = question;
  const set = question.set as (value: unknown) => void;
  switch (input) {
    case 'checkbox':
      return (
        <input
          id={id}
          type="checkbox"
          checked={question.value === true}
          onChange={(event) => set(event.target.checked)}
        />
      );
    case 'select':
      return (
        <select
          id={id}
          value={String(question.value ?? '')}
          onChange={(event) => {
            const picked = options.find((each) => String(pickOf(each)) === event.target.value);
            picked ? set(pickOf(picked)) : clear();
          }}
        >
          <option value="">Choose one</option>
          {options.map((option) => (
            <option key={pickOf(option)} value={pickOf(option)}>
              {option.label}
            </option>
          ))}
        </select>
      );
    case 'checkboxes': {
      const picked = (question.value ?? []) as readonly OptionValue[];
      return (
        <span id={id}>
          {options.map((option) => (
            <label key={pickOf(option)}>
              <input
                type="checkbox"
                checked={picked.includes(pickOf(option))}
                onChange={() => 'toggle' in question && question.toggle(pickOf(option))}
              />
              {option.label}
            </label>
          ))}
        </span>
      );
    }
    case 'numberRange':
      return <RangeInputs id={id} type="number" entered={entered} onChange={set} />;
    case 'dateRange':
      return <RangeInputs id={id} type="date" entered={entered} onChange={set} />;
    case 'number':
      return (
        <input
          id={id}
          type="number"
          value={String(entered ?? '')}
          onChange={(event) =>
            event.target.value === '' ? clear() : set(event.target.valueAsNumber)
          }
        />
      );
    default:
      return (
        <input
          id={id}
          type={input}
          value={String(entered ?? '')}
          onChange={(event) => set(event.target.value)}
        />
      );
  }
};

export const Question = ({ question }: { question: EditableQuestion }) => {
  if (!question.shown) return null;
  const isUnfinished = question.issues.some(({ code }) => code !== 'required');
  return (
    <div className="question">
      <label htmlFor={question.key}>
        {question.label}
        {question.required && ' *'}
      </label>
      <Control question={question} />
      {isUnfinished && <small role="alert">Check this answer.</small>}
      {question.description && <small>{question.description}</small>}
    </div>
  );
};
