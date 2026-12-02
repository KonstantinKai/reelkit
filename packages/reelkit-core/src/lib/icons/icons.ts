/**
 * Default overlay icons, copied from Lucide 0.562.0 (ISC, with portions from
 * Feather under MIT; both notices are in this package's LICENSE).
 *
 * Each glyph is the list of `d` attributes for `<path>` elements drawn on a
 * 24 by 24 view box with `fill="none"`, `stroke="currentColor"`, a stroke
 * width of 2 and round caps and joins. Lucide draws a few glyphs with `<line>`
 * and `<rect>` elements; those are written here as the path with the same
 * geometry, so every binding renders one element type.
 *
 * One export per glyph keeps them tree-shakable: a bundle that never renders
 * an overlay carries none of this data.
 */

/**
 * Lucide `x`: close.
 *
 * @internal
 */
export const kIconX: readonly string[] = ['M18 6 6 18', 'm6 6 12 12'];

/**
 * Lucide `chevron-left`: previous item.
 *
 * @internal
 */
export const kIconChevronLeft: readonly string[] = ['m15 18-6-6 6-6'];

/**
 * Lucide `chevron-right`: next item.
 *
 * @internal
 */
export const kIconChevronRight: readonly string[] = ['m9 18 6-6-6-6'];

/**
 * Lucide `chevron-up`: previous item in a vertical feed.
 *
 * @internal
 */
export const kIconChevronUp: readonly string[] = ['m18 15-6-6-6 6'];

/**
 * Lucide `chevron-down`: next item in a vertical feed.
 *
 * @internal
 */
export const kIconChevronDown: readonly string[] = ['m6 9 6 6 6-6'];

const _kSpeaker =
  'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z';

/**
 * Lucide `volume-2`: sound is on.
 *
 * @internal
 */
export const kIconVolume2: readonly string[] = [
  _kSpeaker,
  'M16 9a5 5 0 0 1 0 6',
  'M19.364 18.364a9 9 0 0 0 0-12.728',
];

/**
 * Lucide `volume-x`: sound is off.
 *
 * @internal
 */
export const kIconVolumeX: readonly string[] = [
  _kSpeaker,
  'M22 9 16 15',
  'M16 9 22 15',
];

/**
 * Lucide `play`.
 *
 * @internal
 */
export const kIconPlay: readonly string[] = [
  'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z',
];

/**
 * Lucide `pause`.
 *
 * @internal
 */
export const kIconPause: readonly string[] = [
  'M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z',
  'M6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z',
];

/**
 * Lucide `maximize`: enter fullscreen.
 *
 * @internal
 */
export const kIconMaximize: readonly string[] = [
  'M8 3H5a2 2 0 0 0-2 2v3',
  'M21 8V5a2 2 0 0 0-2-2h-3',
  'M3 16v3a2 2 0 0 0 2 2h3',
  'M16 21h3a2 2 0 0 0 2-2v-3',
];

/**
 * Lucide `minimize`: exit fullscreen.
 *
 * @internal
 */
export const kIconMinimize: readonly string[] = [
  'M8 3v3a2 2 0 0 1-2 2H3',
  'M21 8h-3a2 2 0 0 1-2-2V3',
  'M3 16h3a2 2 0 0 1 2 2v3',
  'M16 21v-3a2 2 0 0 1 2-2h3',
];

/**
 * Lucide `download`.
 *
 * @internal
 */
export const kIconDownload: readonly string[] = [
  'M12 15V3',
  'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4',
  'm7 10 5 5 5-5',
];

/**
 * Lucide `heart`: like.
 *
 * @internal
 */
export const kIconHeart: readonly string[] = [
  'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5',
];

/**
 * Lucide `image-off`: media failed to load.
 *
 * @internal
 */
export const kIconImageOff: readonly string[] = [
  'M2 2 22 22',
  'M10.41 10.41a2 2 0 1 1-2.83-2.83',
  'M13.5 13.5 6 21',
  'M18 12 21 15',
  'M3.59 3.59A1.99 1.99 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59',
  'M21 15V5a2 2 0 0 0-2-2H9',
];
