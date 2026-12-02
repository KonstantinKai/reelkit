import type { TemplateRef } from '@angular/core';
import {
  type OverlayIconDefaults,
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
} from '@reelkit/angular';

/**
 * Names of the icons the lightbox draws. The same names are used by the React
 * and Vue lightboxes.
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
 * Icons that replace the lightbox defaults, by name. Each value is an
 * `ng-template` rendered without context, so size the icon inside it
 * yourself; any name left out keeps its default.
 */
export type LightboxIcons = Partial<Record<LightboxIconKey, TemplateRef<void>>>;

/** @internal */
export const lightboxIconDefaults: OverlayIconDefaults<LightboxIconKey> = {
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
};
