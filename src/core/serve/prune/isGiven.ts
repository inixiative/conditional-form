/** Whether a path reads the actor or the context, and not an answer: only their names have a colon. */
export const isGiven = (path: string): boolean => path.includes(':');
