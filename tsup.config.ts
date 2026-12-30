import { react } from '@inixiative/config/tsup';

export default react({
  entry: { index: 'src/index.ts', 'react/index': 'src/react/index.ts' },
  external: ['@inixiative/json-rules'],
});
