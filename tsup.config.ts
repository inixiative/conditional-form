import { node } from '@inixiative/config/tsup';

export default node({
  entry: { index: 'src/index.ts' },
  external: ['@inixiative/json-rules'],
});
