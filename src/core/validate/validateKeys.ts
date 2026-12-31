import { invariant } from 'es-toolkit';

const KEY = /^(?!\d+(\.|$))[\w-]+(\.(?!\d+(\.|$))[\w-]+)*$/;

/** Each key needs a place of its own in one record. */
export const validateKeys = (keys: readonly string[]): void => {
  const seen = new Set<string>();
  for (const key of keys) {
    invariant(
      key && KEY.test(key) && !key.split('.').some((name) => name in Object.prototype),
      `${key} is not a key; use names joined by dots, such as configuration.rounds`,
    );
    invariant(!seen.has(key), `${key} is asked twice`);
    seen.add(key);
  }
  const inside = keys.find((key) => keys.some((other) => key.startsWith(`${other}.`)));
  invariant(!inside, `${inside} is inside another question's answer`);
};
