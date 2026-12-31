import { invariant } from 'es-toolkit';
import { INPUTS } from '../../shared/inputs';
import { VALUE_TYPES } from '../../shared/valueTypes';

const NAMES: Record<'type' | 'input', readonly unknown[]> = { type: VALUE_TYPES, input: INPUTS };

export const validateName = (owner: string, kind: 'type' | 'input', name: unknown): void =>
  invariant(
    NAMES[kind].includes(name),
    `${owner} has the ${kind} ${name}, which is not one of ${NAMES[kind].join(', ')}`,
  );
