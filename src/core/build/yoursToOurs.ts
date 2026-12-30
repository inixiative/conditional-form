import type { Names } from './engineGlobals';

/** A name the settings don't mention is taken as ours. */
export const yoursToOurs = <Ours extends string>(names: Names<Ours> | undefined, yours: unknown) =>
  (Object.entries(names ?? {}).find(([, each]) => [each].flat().includes(yours as string))?.[0] ??
    yours) as Ours;
