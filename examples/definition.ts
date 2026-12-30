import { type FormDefinition, modelsToQuestions } from '../src';
import { config } from './models';
import { rows } from './rows';

/** The questions stored as rows, and three written by hand. */
export const eventForm: FormDefinition = {
  id: 'event',
  questions: [
    ...modelsToQuestions({ config, data: rows }).questions,
    {
      key: 'seats',
      type: 'Int',
      input: 'number',
      label: 'Seats in the store',
      description: 'A number within your range of players shows a question below.',
    },
    {
      key: 'overflow',
      type: 'String',
      input: 'text',
      label: 'You may run out of seats. Where will the rest play?',
      showWhen: { field: 'seats', operator: 'between', path: 'players' },
    },
    {
      key: 'terms',
      type: 'Boolean',
      input: 'checkbox',
      label: 'I agree to the terms',
      requiredWhen: true,
    },
  ],
};
