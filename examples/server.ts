import { answersToRecord, type BuiltForm, buildForm, displayForm } from '../src';
import { eventForm } from './definition';

export type Tier = 'basic' | 'premier';

const overTheWire = <Value>(value: Value): Value => JSON.parse(JSON.stringify(value)) as Value;

const buildFor = (tier: Tier) =>
  buildForm({ definition: eventForm, context: { 'owner:Store': { tier } } });

/** What the page is given: built for this store, with no trace of its tier. */
export const openForm = (tier: Tier): BuiltForm => overTheWire(buildFor(tier));

/** What a submit keeps: worked out again from the same form, whatever the page sent. */
export const submitForm = (tier: Tier, sent: Record<string, unknown>) => {
  const { answers, issues } = displayForm({ form: buildFor(tier), draft: overTheWire(sent) });
  return { record: answersToRecord(answers), issues };
};
