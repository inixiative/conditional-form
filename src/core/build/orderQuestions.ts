type Dependencies = { questionId: string; dependsOn: readonly string[] };

/** Puts every question after the ones that decide it, or returns the first cycle found. */
export const orderQuestions = (
  questionIds: readonly string[],
  dependencies: readonly Dependencies[],
): { order: string[]; cycle?: string[] } => {
  const dependsOn = new Map<string, string[]>(questionIds.map((questionId) => [questionId, []]));
  for (const each of dependencies) dependsOn.get(each.questionId)?.push(...each.dependsOn);
  const order: string[] = [];
  const done = new Set<string>();
  const path: string[] = [];

  const visit = (questionId: string): string[] | undefined => {
    if (done.has(questionId)) return undefined;
    const start = path.indexOf(questionId);
    if (start >= 0) return [...path.slice(start), questionId];
    path.push(questionId);
    for (const dependency of dependsOn.get(questionId) ?? []) {
      const cycle = visit(dependency);
      if (cycle) return cycle;
    }
    path.pop();
    done.add(questionId);
    order.push(questionId);
    return undefined;
  };

  for (const questionId of questionIds) {
    const cycle = visit(questionId);
    if (cycle) return { order, cycle };
  }
  return { order };
};
