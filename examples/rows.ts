import type { ModelRows } from '../src';

const isPremier = { field: 'owner:Store.tier', operator: 'equals', value: 'premier' };

const casual = { id: 'casual', name: 'Casual' };
const regional = { id: 'regional', name: 'Regional (premier stores)', conditions: isPremier };

/** What a server would load for one form. */
export const rows: ModelRows = {
  'app:Level': [casual, { id: 'open', name: 'Open' }, regional],
  'app:Category': [
    { id: 'league', name: 'League' },
    { id: 'tournament', name: 'Tournament' },
  ],
  'app:Template': [
    { id: 'weekly', name: 'Weekly league', categoryId: 'league', levels: [casual] },
    { id: 'swiss', name: 'Swiss', categoryId: 'tournament', levels: [casual, regional] },
    { id: 'knockout', name: 'Knockout', categoryId: 'tournament', levels: [casual, regional] },
  ],
  'app:Question': [
    { id: 'players', key: 'players', type: 'IntRange', input: 'numberRange', label: 'Players' },
    { id: 'dates', key: 'dates', type: 'DateRange', input: 'dateRange', label: 'Dates' },
    { id: 'rounds', key: 'configuration.rounds', type: 'Int', input: 'select', label: 'Rounds' },
    {
      id: 'extras',
      key: 'configuration.extras',
      type: 'String[]',
      input: 'checkboxes',
      label: 'Extras',
      other: true,
    },
  ],
  'app:Option': [
    { questionId: 'rounds', id: 'three', value: 3, label: '3 rounds' },
    { questionId: 'rounds', id: 'five', value: 5, label: '5 rounds', isAlwaysShown: true },
    { questionId: 'rounds', id: 'seven', value: 7, label: '7 rounds' },
    { questionId: 'extras', id: 'judge', value: 'judge', label: 'A judge', isAlwaysShown: true },
    { questionId: 'extras', id: 'stream', value: 'stream', label: 'A stream', isAlwaysShown: true },
  ],
  'app:FormQuestion': [
    { questionId: 'dates', requiredWhen: true, description: 'Both days are included.' },
    { questionId: 'players' },
  ],
  'app:ResourceQuestion': [
    { questionId: 'rounds', resourceModel: 'Category', resourceCategoryId: 'tournament' },
    { questionId: 'extras', resourceModel: 'Category', resourceCategoryId: 'tournament' },
  ],
  'app:ResourceOption': [
    { optionId: 'three', resourceModel: 'Template', resourceTemplateId: 'swiss' },
    { optionId: 'seven', resourceModel: 'Template', resourceTemplateId: 'swiss' },
  ],
};
