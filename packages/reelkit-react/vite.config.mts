/// <reference types='vitest' />
import { defineConfig } from 'vite';
import { configDefaults } from 'vitest/config';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import * as path from 'path';
import {
  asBeforeWriteFile,
  createSpecifierRewriter,
} from '../../scripts/lib/dtsSpecifiers.mjs';
import tsconfigPaths from 'vite-tsconfig-paths';

const beforeWriteFile = asBeforeWriteFile(
  createSpecifierRewriter({
    outDir: path.join(import.meta.dirname, 'dist'),
    srcDir: path.join(import.meta.dirname, 'src'),
  }),
);

export default defineConfig(() => ({
  root: import.meta.dirname,
  cacheDir: '../../node_modules/.vite/packages/reelkit-react',
  plugins: [
    react(),
    tsconfigPaths({ projects: ['../../tsconfig.base.json'] }),
    dts({
      entryRoot: 'src',
      tsconfigPath: path.join(import.meta.dirname, 'tsconfig.lib.json'),
      pathsToAliases: false,
      beforeWriteFile,
    }),
  ],
  // Uncomment this if you are using workers.
  // worker: {
  //   plugins: () => [ tsconfigPaths({ projects: ['../../tsconfig.base.json'] }) ],
  // },
  // Configuration for building your library.
  // See: https://vite.dev/guide/build.html#library-mode
  build: {
    outDir: './dist',
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
    lib: {
      // The router adapter is a separate entry so the main entry never pulls
      // `react-router-dom`. An app without a router imports only `index`.
      entry: {
        index: 'src/index.ts',
        'react-router-url-adapter': 'src/react-router-url-adapter.ts',
      },
      // Change this to the formats you want to support.
      // Don't forget to update your package.json as well.
      formats: ['es' as const],
    },
    rollupOptions: {
      // External packages that should not be bundled into your library.
      external: [
        'react',
        'react-dom',
        'react/jsx-runtime',
        '@reelkit/core',
        'react-router-dom',
      ],
    },
  },
  test: {
    watch: false,
    globals: true,
    environment: 'jsdom',
    reporters: ['default'],
    coverage: {
      reportsDirectory: '../../coverage/packages/reelkit-react',
      provider: 'v8' as const,
    },
    projects: [
      {
        extends: true as const,
        test: {
          name: 'reelkit-react',
          include: [
            '{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}',
          ],
          exclude: [...configDefaults.exclude, 'src/test-react19/**'],
        },
      },
      {
        // The workspace runs React 18; this project renders the same source
        // under React 19, installed beside it as `react-19`/`react-dom-19`.
        extends: true as const,
        resolve: {
          alias: [
            { find: /^react-dom(\/.*)?$/, replacement: 'react-dom-19$1' },
            { find: /^react(\/.*)?$/, replacement: 'react-19$1' },
          ],
        },
        test: {
          name: 'reelkit-react-react19',
          include: ['src/test-react19/**/*.spec.tsx'],
          setupFiles: ['src/test-react19/setup.ts'],
        },
      },
    ],
  },
}));
