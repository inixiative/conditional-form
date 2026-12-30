type RangeInputsProps = {
  id: string;
  type: 'number' | 'date';
  /** What was entered so far: either end can still be missing. */
  entered: unknown;
  onChange: (range: [unknown, unknown]) => void;
};

export const RangeInputs = ({ id, type, entered, onChange }: RangeInputsProps) => {
  const ends = Array.isArray(entered) ? entered : [null, null];
  const change = (index: 0 | 1, { value, valueAsNumber }: HTMLInputElement) => {
    const next: [unknown, unknown] = [ends[0], ends[1]];
    next[index] = value === '' ? null : type === 'number' ? valueAsNumber : value;
    onChange(next);
  };
  return (
    <span>
      <input
        id={id}
        type={type}
        value={ends[0] ?? ''}
        onChange={(event) => change(0, event.target)}
      />
      {' to '}
      <input
        aria-label="to"
        type={type}
        value={ends[1] ?? ''}
        onChange={(event) => change(1, event.target)}
      />
    </span>
  );
};
