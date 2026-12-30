import type { BuiltInInput, ValueType } from '../shared/types';

type Inputs = { withoutOptions: readonly BuiltInInput[]; withOptions: readonly BuiltInInput[] };

const PICK_ONE = ['radio', 'select'] as const;
const PICK_SEVERAL = ['checkboxes', 'multiSelect'] as const;

/** The inputs that suit each type, without options and with them. */
export const INPUTS: Record<ValueType, Inputs> = {
  String: { withoutOptions: ['text', 'textarea', 'email'], withOptions: PICK_ONE },
  Boolean: { withoutOptions: ['checkbox', 'toggle'], withOptions: [] },
  Int: { withoutOptions: ['number', 'slider'], withOptions: PICK_ONE },
  Decimal: { withoutOptions: ['number', 'slider'], withOptions: PICK_ONE },
  Date: { withoutOptions: ['date'], withOptions: PICK_ONE },
  DateTime: { withoutOptions: ['dateTime'], withOptions: PICK_ONE },
  Json: { withoutOptions: [], withOptions: [] },
  'String[]': { withoutOptions: ['tags'], withOptions: PICK_SEVERAL },
  'Int[]': { withoutOptions: ['tags'], withOptions: PICK_SEVERAL },
  IntRange: { withoutOptions: ['numberRange'], withOptions: [] },
  DecimalRange: { withoutOptions: ['numberRange'], withOptions: [] },
  DateRange: { withoutOptions: ['dateRange'], withOptions: [] },
  DateTimeRange: { withoutOptions: ['dateTimeRange'], withOptions: [] },
};
