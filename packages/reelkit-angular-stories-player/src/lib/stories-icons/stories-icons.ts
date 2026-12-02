import type { TemplateRef } from '@angular/core';
import {
  type OverlayIconDefaults,
  kIconChevronLeft,
  kIconChevronRight,
  kIconImageOff,
  kIconPause,
  kIconPlay,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/angular';

/**
 * Names of the icons the stories player draws. The same names are used by the
 * React and Vue stories players.
 */
export type StoriesIconKey =
  | 'close'
  | 'prev'
  | 'next'
  | 'soundOn'
  | 'soundOff'
  | 'play'
  | 'pause'
  | 'error';

/**
 * Icons that replace the stories player defaults, by name. Each value is an
 * `ng-template` rendered without context, so size the icon inside it
 * yourself; any name left out keeps its default.
 */
export type StoriesIcons = Partial<Record<StoriesIconKey, TemplateRef<void>>>;

/** @internal */
export const storiesIconDefaults: OverlayIconDefaults<StoriesIconKey> = {
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronLeft, size: 28 },
  next: { glyph: kIconChevronRight, size: 28 },
  soundOn: { glyph: kIconVolume2, size: 20 },
  soundOff: { glyph: kIconVolumeX, size: 20 },
  play: { glyph: kIconPlay, size: 20 },
  pause: { glyph: kIconPause, size: 20 },
  error: { glyph: kIconImageOff, size: 48, strokeWidth: 1.5 },
};
