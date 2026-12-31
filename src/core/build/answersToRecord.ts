import { set } from 'es-toolkit/compat';

/** Puts each answer where its key says: `{ 'configuration.rounds': 5 }` becomes
 *  `{ configuration: { rounds: 5 } }`. */
export const answersToRecord = (
  answers: Readonly<Record<string, unknown>>,
): Record<string, unknown> => {
  const record: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(answers)) set(record, key.split('.'), value);
  return record;
};
