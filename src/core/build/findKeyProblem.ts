const KEY = /^(?!\d+(\.|$))[\w-]+(\.(?!\d+(\.|$))[\w-]+)*$/;

/** What stops these keys from each having a place of their own in one record. */
export const findKeyProblem = (keys: readonly string[]): string | undefined => {
  const seen = new Set<string>();
  for (const key of keys) {
    if (!KEY.test(key) || key.split('.').some((name) => name in Object.prototype))
      return `${key} is not a key; use names joined by dots, such as configuration.rounds`;
    if (seen.has(key)) return `${key} is asked twice`;
    seen.add(key);
  }
  const inside = keys.find((key) => keys.some((other) => key.startsWith(`${other}.`)));
  return inside && `${inside} is inside another question's answer`;
};
