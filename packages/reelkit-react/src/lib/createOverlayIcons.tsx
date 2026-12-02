import {
  createContext,
  useContext,
  type Context,
  type FC,
  type ReactNode,
} from 'react';
import { OverlayIcon, type OverlayIconProps } from './OverlayIcon';

/** Default glyph, size and stroke width for each icon name of an overlay. */
export type OverlayIconDefaults<K extends string> = Record<K, OverlayIconProps>;

/** What {@link createOverlayIcons} returns for one overlay. */
export interface OverlayIconSet<K extends string> {
  /**
   * Provide the overlay's `icons` prop with it, around everything the overlay
   * renders, so control components inside pick the overrides up.
   */
  IconsContext: Context<Partial<Record<K, ReactNode>> | undefined>;

  /**
   * Draws one icon: `icon` when given, else the nearest overlay's entry for
   * `name`, else the default.
   */
  Icon: FC<{ name: K; icon?: ReactNode }>;
}

/**
 * Builds the icon override machinery of an overlay from its default icons:
 * a context the overlay fills with its `icons` prop, and an `Icon` component
 * its buttons render. The lightbox and the players are built on it; use it
 * to give a custom overlay the same `icons` prop.
 *
 * Overrides are rendered as given, so their size is up to whoever passes
 * them.
 *
 * @typeParam K - Union of the icon names the overlay draws.
 * @param defaults - One entry per name, drawn when neither the button nor the
 * overlay overrides that icon.
 * @returns The context the overlay fills with its `icons`, and the `Icon`
 * component its buttons render. Create the set once, at module level: a new
 * context per render would cut the buttons off from the overlay's overrides.
 *
 * @example
 * ```tsx
 * import { createOverlayIcons, kIconX } from '@reelkit/react';
 *
 * type MyIconKey = 'close';
 * const { IconsContext, Icon } = createOverlayIcons<MyIconKey>({
 *   close: { glyph: kIconX, size: 24 },
 * });
 *
 * function MyOverlay({ icons }: { icons?: Partial<Record<MyIconKey, ReactNode>> }) {
 *   return (
 *     <IconsContext.Provider value={icons}>
 *       <button aria-label="Close"><Icon name="close" /></button>
 *     </IconsContext.Provider>
 *   );
 * }
 * ```
 */
export function createOverlayIcons<K extends string>(
  defaults: OverlayIconDefaults<K>,
): OverlayIconSet<K> {
  const IconsContext = createContext<Partial<Record<K, ReactNode>> | undefined>(
    undefined,
  );

  const Icon: FC<{ name: K; icon?: ReactNode }> = ({ name, icon }) => {
    const icons = useContext(IconsContext);
    if (icon !== undefined) return icon;
    const inherited = icons?.[name];
    if (inherited !== undefined) return inherited;
    return <OverlayIcon {...defaults[name]} />;
  };

  return { IconsContext, Icon };
}
