import type { Framework } from './frameworkSignal';

/*
 * Measured package sizes shown on the installation page. They live here
 * rather than in the page so every locale shows the same numbers and
 * `scripts/update-sizes.mjs` has a single place to rewrite them.
 */

export interface BundleSize {
  name: string;
  js: string;
  gzip: string;
  css: string;
  cssGzip: string;
  framework?: Framework;
}

export const kBundleSizes: BundleSize[] = [
  {
    name: '@reelkit/core',
    js: '31.4 kB',
    gzip: '12.0 kB',
    css: '-',
    cssGzip: '-',
  },
  {
    name: '@reelkit/react',
    js: '15.2 kB',
    gzip: '5.5 kB',
    css: '-',
    cssGzip: '-',
    framework: 'react',
  },
  {
    name: '@reelkit/react-reel-player',
    js: '17.8 kB',
    gzip: '5.6 kB',
    css: '9.8 kB',
    cssGzip: '2.1 kB',
    framework: 'react',
  },
  {
    name: '@reelkit/react-lightbox',
    js: '13.5 kB',
    gzip: '4.3 kB',
    css: '7.9 kB',
    cssGzip: '1.6 kB',
    framework: 'react',
  },
  {
    name: '@reelkit/react-stories-player',
    js: '25.9 kB',
    gzip: '7.7 kB',
    css: '10.0 kB',
    cssGzip: '2.1 kB',
    framework: 'react',
  },
  {
    name: '@reelkit/angular',
    js: '74.2 kB',
    gzip: '16.7 kB',
    css: '-',
    cssGzip: '-',
    framework: 'angular',
  },
  {
    name: '@reelkit/angular-reel-player',
    js: '151.3 kB',
    gzip: '25.1 kB',
    css: '15.4 kB',
    cssGzip: '3.7 kB',
    framework: 'angular',
  },
  {
    name: '@reelkit/angular-lightbox',
    js: '118.1 kB',
    gzip: '19.9 kB',
    css: '10.6 kB',
    cssGzip: '2.5 kB',
    framework: 'angular',
  },
  {
    name: '@reelkit/vue',
    js: '16.8 kB',
    gzip: '5.7 kB',
    css: '-',
    cssGzip: '-',
    framework: 'vue',
  },
  {
    name: '@reelkit/vue-reel-player',
    js: '22.1 kB',
    gzip: '6.5 kB',
    css: '9.8 kB',
    cssGzip: '2.1 kB',
    framework: 'vue',
  },
  {
    name: '@reelkit/vue-lightbox',
    js: '19.5 kB',
    gzip: '5.3 kB',
    css: '7.0 kB',
    cssGzip: '1.4 kB',
    framework: 'vue',
  },
  {
    name: '@reelkit/vue-stories-player',
    js: '26.3 kB',
    gzip: '8.2 kB',
    css: '10.0 kB',
    cssGzip: '2.1 kB',
    framework: 'vue',
  },
];

export interface LibraryWeight {
  name: string;
  gzip: string;
  virtualization: boolean | 'plugin';
}

/** ReelKit against other carousel libraries, in the order the page lists them. */
export const kLibraryComparison: LibraryWeight[] = [
  {
    name: 'ReelKit (core + react)',
    gzip: '17.5 kB',
    virtualization: true,
  },
  {
    name: 'ReelKit (core + angular)',
    gzip: '28.7 kB',
    virtualization: true,
  },
  {
    name: 'ReelKit (core + vue)',
    gzip: '17.7 kB',
    virtualization: true,
  },
  {
    name: 'Swiper',
    gzip: '~25 kB',
    virtualization: 'plugin',
  },
  {
    name: 'Embla Carousel',
    gzip: '~7 kB',
    virtualization: false,
  },
  {
    name: 'keen-slider',
    gzip: '~6 kB',
    virtualization: false,
  },
];
