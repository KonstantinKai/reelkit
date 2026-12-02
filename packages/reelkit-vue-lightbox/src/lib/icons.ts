import type { Component, PropType } from 'vue';
import {
  createOverlayIcons,
  kIconChevronLeft,
  kIconChevronRight,
  kIconDownload,
  kIconImageOff,
  kIconMaximize,
  kIconMinimize,
  kIconPause,
  kIconPlay,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/vue';

/**
 * Names of the icons the lightbox draws. The same names are used by the React
 * and Angular lightboxes.
 */
export type LightboxIconKey =
  | 'close'
  | 'prev'
  | 'next'
  | 'soundOn'
  | 'soundOff'
  | 'play'
  | 'pause'
  | 'fullscreenEnter'
  | 'fullscreenExit'
  | 'download'
  | 'error';

/**
 * Icons that replace the lightbox defaults, by name. Each value is a
 * component rendered without props, so size it yourself; any name left out
 * keeps its default.
 */
export type LightboxIcons = Partial<Record<LightboxIconKey, Component>>;

const _kIcons = createOverlayIcons<LightboxIconKey>({
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronLeft, size: 32 },
  next: { glyph: kIconChevronRight, size: 32 },
  soundOn: { glyph: kIconVolume2, size: 20 },
  soundOff: { glyph: kIconVolumeX, size: 20 },
  play: { glyph: kIconPlay, size: 20 },
  pause: { glyph: kIconPause, size: 20 },
  fullscreenEnter: { glyph: kIconMaximize, size: 20 },
  fullscreenExit: { glyph: kIconMinimize, size: 20 },
  download: { glyph: kIconDownload, size: 20 },
  error: { glyph: kIconImageOff, size: 48, strokeWidth: 1.5 },
});

/**
 * Prop definition for one icon override on a control component.
 *
 * @internal
 */
export const iconProp = {
  type: [Object, Function] as PropType<Component>,
  default: undefined,
};

/**
 * Prop definition for a map of icon overrides.
 *
 * @internal
 */
export const iconsProp = {
  type: Object as PropType<LightboxIcons>,
  default: undefined,
};

/**
 * Hands the overlay's `icons` to every control component rendered inside it.
 *
 * @internal
 */
export const provideLightboxIcons = _kIcons.provideIcons;

/**
 * Returns a renderer for lightbox icons. Call it in `setup`; the renderer
 * draws the component's own icon when given, else the nearest overlay's
 * `icons` entry, else the default.
 *
 * @internal
 */
export const useLightboxIcon = _kIcons.useIcon;
