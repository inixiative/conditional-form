import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    react: 'src/react/index.ts',
  },
  format: ['cjs', 'esm'],
  dts: { compilerOptions: { ignoreDeprecations: '6.0' } },
  clean: true,
  external: ['react', 'react-dom'],
  sourcemap: true,
  minify: false,
  bundle: true,
  splitting: false,
  treeshake: true,
});