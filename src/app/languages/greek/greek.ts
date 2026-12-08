const base = 'data/greek';
const areas = ['morphology', 'syntax', 'vocabulary', 'semantics'];

export const greek = {
  slug: 'grego',
  label: 'Grego',
  lang: 'grc',
  dir: 'ltr',
  available: true,
  lessons: areas.map(area => base + '/lessons/' + area + '.json'),
  articles: areas.map(area => base + '/articles/' + area + '.json'),
  vocabulary: base + '/vocabulary/entries.json',
  forms: base + '/vocabulary/forms',
  reading: base + '/reading'
} as const;
