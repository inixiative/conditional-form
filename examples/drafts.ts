import type { CreateDraftOptions } from '../src';

export type Start = 'blank' | 'lastEvent' | 'paused';

/** What a form can start from. */
export const starts: Record<Start, Pick<CreateDraftOptions, 'record' | 'saved'>> = {
  blank: {},
  lastEvent: {
    record: {
      id: 'event-1',
      levelId: 'casual',
      categoryId: 'tournament',
      templateId: 'swiss',
      configuration: { rounds: 'seven', extras: ['judge'] },
      players: [8, 32],
      dates: [new Date('2027-03-01T00:00:00Z'), new Date('2027-03-05T00:00:00Z')],
    },
  },
  paused: {
    saved: {
      levelId: 'casual',
      categoryId: 'league',
      'configuration.rounds': 'three',
      'configuration.extras': ['other'],
      'configuration.extrasOther': 'A trophy',
      players: [8, null],
    },
  },
};
