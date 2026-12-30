import type { EditableQuestion } from '../src/react';

const Control = ({ question }: { question: EditableQuestion }) => {
  const id = question.questionId;
  switch (question.kind) {
    case 'boolean':
      return (
        <input
          id={id}
          type="checkbox"
          checked={question.value ?? false}
          onChange={(event) => question.set(event.target.checked)}
        />
      );
    case 'choice':
      return (
        <select
          id={id}
          value={question.value ?? ''}
          onChange={(event) =>
            event.target.value ? question.set(event.target.value) : question.clear()
          }
        >
          <option value="">Choose one</option>
          {question.options.map(({ optionId, label }) => (
            <option key={optionId} value={optionId}>
              {label}
            </option>
          ))}
        </select>
      );
    case 'multiChoice':
      return (
        <span id={id}>
          {question.options.map(({ optionId, label }) => (
            <label key={optionId}>
              <input
                type="checkbox"
                checked={question.value?.includes(optionId) ?? false}
                onChange={() => question.toggle(optionId)}
              />
              {label}
            </label>
          ))}
        </span>
      );
    case 'number':
      return (
        <input
          id={id}
          type="number"
          value={question.value ?? ''}
          onChange={(event) =>
            event.target.value === '' ? question.clear() : question.set(event.target.valueAsNumber)
          }
        />
      );
    default:
      return (
        <input
          id={id}
          type={question.kind}
          value={question.value ?? ''}
          onChange={(event) => question.set(event.target.value)}
        />
      );
  }
};

export const Question = ({ question }: { question: EditableQuestion }) => {
  if (!question.shown) return null;
  return (
    <div className="question">
      <label htmlFor={question.questionId}>
        {question.label}
        {question.required && ' *'}
      </label>
      <Control question={question} />
      {question.description && <small>{question.description}</small>}
    </div>
  );
};
