type Dependencies = { key: string; dependsOn: readonly string[] };

/** Puts every question after the ones that decide it, or returns the first cycle found. */
export const orderQuestions = (
  keys: readonly string[],
  dependencies: readonly Dependencies[],
): { order: string[]; cycle?: string[] } => {
  const dependsOn = new Map<string, string[]>(keys.map((key) => [key, []]));
  for (const each of dependencies) dependsOn.get(each.key)?.push(...each.dependsOn);
  const order: string[] = [];
  const done = new Set<string>();
  const path: string[] = [];

  const visit = (key: string): string[] | undefined => {
    if (done.has(key)) return undefined;
    const start = path.indexOf(key);
    if (start >= 0) return [...path.slice(start), key];
    path.push(key);
    for (const dependency of dependsOn.get(key) ?? []) {
      const cycle = visit(dependency);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(key);
    order.push(key);
    return undefined;
  };

  for (const key of keys) {
    const cycle = visit(key);
    if (cycle) return { order, cycle };
  }
  return { order };
};
