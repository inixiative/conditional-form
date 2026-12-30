import type { ScalarQuestion } from '../shared/types';
import { isBlank } from './isBlank';
import { isOfKind } from './isOfKind';
import type { WorkedOutQuestion } from './types';

export const workOutScalar = ({ kind }: ScalarQuestion, entered: unknown): WorkedOutQuestion => {
  const untouched = kind === 'boolean' ? false : undefined;
  if (isBlank(entered)) return { status: 'shown', value: untouched };
  if (!isOfKind(kind, entered)) return { status: 'shown', value: untouched, invalidType: true };
  return { status: 'shown', value: entered };
};
