import type { ReactNode } from 'react';
import {
  createOverlayIcons,
  kIconChevronDown,
  kIconChevronLeft,
  kIconChevronRight,
  kIconChevronUp,
  kIconHeart,
  kIconImageOff,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/react';

/**
 * Names of the icons the reel player draws. `prev` and `next` are the
 * vertical feed arrows; `nestedPrev` and `nestedNext` are the arrows of a
 * multi-media post. The same names are used by the Vue and Angular players.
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
 * Icons that replace the reel player defaults, by name. Each value is
 * rendered as given, so size it yourself; any name left out keeps its default.
 */
export type ReelPlayerIcons = Partial<Record<ReelPlayerIconKey, ReactNode>>;

const _kIcons = createOverlayIcons<ReelPlayerIconKey>({
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronUp, size: 28 },
  next: { glyph: kIconChevronDown, size: 28 },
  nestedPrev: { glyph: kIconChevronLeft, size: 24 },
  nestedNext: { glyph: kIconChevronRight, size: 24 },
  soundOn: { glyph: kIconVolume2, size: 22 },
  soundOff: { glyph: kIconVolumeX, size: 22 },
  like: { glyph: kIconHeart, size: 16 },
  error: { glyph: kIconImageOff, size: 48, strokeWidth: 1.5 },
});

/**
 * Carries the overlay's `icons` to every control component inside it.
 * @internal
 */
export const ReelPlayerIconsContext = _kIcons.IconsContext;

/**
 * Draws one reel player icon: the component's own `icon` when given, else the
 * nearest overlay's `icons` entry, else the default.
 * @internal
 */
export const ReelPlayerIcon = _kIcons.Icon;
