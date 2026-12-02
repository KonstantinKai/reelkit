import type { ReactNode } from 'react';
import {
  createOverlayIcons,
  kIconChevronLeft,
  kIconChevronRight,
  kIconImageOff,
  kIconPause,
  kIconPlay,
  kIconVolume2,
  kIconVolumeX,
  kIconX,
} from '@reelkit/react';

/**
 * Names of the icons the stories player draws. The same names are used by the
 * Vue and Angular stories players.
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
 * Icons that replace the stories player defaults, by name. Each value is
 * rendered as given, so size it yourself; any name left out keeps its default.
 */
export type StoriesIcons = Partial<Record<StoriesIconKey, ReactNode>>;

const _kIcons = createOverlayIcons<StoriesIconKey>({
  close: { glyph: kIconX, size: 24 },
  prev: { glyph: kIconChevronLeft, size: 28 },
  next: { glyph: kIconChevronRight, size: 28 },
  soundOn: { glyph: kIconVolume2, size: 20 },
  soundOff: { glyph: kIconVolumeX, size: 20 },
  play: { glyph: kIconPlay, size: 20 },
  pause: { glyph: kIconPause, size: 20 },
  error: { glyph: kIconImageOff, size: 48, strokeWidth: 1.5 },
});

/**
 * Carries the overlay's `icons` to every control component inside it.
 * @internal
 */
export const StoriesIconsContext = _kIcons.IconsContext;

/**
 * Draws one stories player icon: the component's own `icon` when given, else
 * the nearest overlay's `icons` entry, else the default.
 * @internal
 */
export const StoriesIcon = _kIcons.Icon;
