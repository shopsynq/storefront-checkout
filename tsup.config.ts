import { defineConfig } from 'tsup';

export default defineConfig({
  entry: { index: 'src/index.ts' },
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
  sourcemap: true,
  treeshake: true,
  external: [
    'react',
    'react-dom',
    '@tanstack/react-query',
    '@shopsynq/storefront-sdk',
    '@shopsynq/storefront-sdk/react',
    'lucide-react',
    'sonner',
  ],
  esbuildOptions(options) {
    options.jsx = 'automatic';
  },
});
