import type { TemplateRef } from '@angular/core';
import {
  type OverlayIconDefaults,
  kIconChevronDown,
  kIconChevronLeft,
  kIconChevronRight,
  kIconChevronUp,
  kIconHeart,
  kIconImageOff,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/angular';

/**
 * Names of the icons the reel player draws. The same names are used by the
 * React and Vue reel players.
 */
export type ReelPlayerIconKey =
  | 'close'
  | 'prev'
  | 'next'
  | 'nestedPrev'
  | 'nestedNext'
  | 'soundOn'
  | 'soundOff'
  | 'like'
  | 'error';

/**
 * Icons that replace the reel player defaults, by name. Each value is an
 * `ng-template` rendered without context, so size the icon inside it
 * yourself; any name left out keeps its default.
 */
export type ReelPlayerIcons = Partial<
  Record<ReelPlayerIconKey, TemplateRef<void>>
>;

/** @internal */
export const reelPlayerIconDefaults: OverlayIconDefaults<ReelPlayerIconKey> = {
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronUp, size: 28 },
  next: { glyph: kIconChevronDown, size: 28 },
  nestedPrev: { glyph: kIconChevronLeft, size: 24 },
  nestedNext: { glyph: kIconChevronRight, size: 24 },
  soundOn: { glyph: kIconVolume2, size: 22 },
  soundOff: { glyph: kIconVolumeX, size: 22 },
  like: { glyph: kIconHeart, size: 16 },
  error: { glyph: kIconImageOff, size: 48, strokeWidth: 1.5 },
};
