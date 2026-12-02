import type { FC } from 'react';

/** Props for the {@link OverlayIcon} component. */
export interface OverlayIconProps {
  /**
   * Path data of the glyph to draw: one of the `kIcon*` exports, or any list
   * of `d` strings drawn on a 24 by 24 view box.
   */
  glyph: readonly string[];

  /** Width and height of the icon, in pixels. */
  size: number;

  /**
   * Stroke width on the 24 by 24 view box.
   * @default 2
   */
  strokeWidth?: number;
}

/**
 * Draws one of the default overlay icons as an inline `<svg>` that takes its
 * colour from `currentColor`. The overlay packages use it for their buttons;
 * a custom overlay can use it to match their look.
 *
 * The icon is decorative (`aria-hidden`), so give the surrounding button its
 * own `aria-label`.
 *
 * @example
 * ```tsx
 * import { OverlayIcon, kIconX } from '@reelkit/react';
 *
 * <button aria-label="Close" onClick={onClose}>
 *   <OverlayIcon glyph={kIconX} size={24} />
 * </button>
 * ```
 */
export const OverlayIcon: FC<OverlayIconProps> = ({
  glyph,
  size,
  strokeWidth = 2,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {glyph.map((d) => (
      <path key={d} d={d} />
    ))}
  </svg>
);
