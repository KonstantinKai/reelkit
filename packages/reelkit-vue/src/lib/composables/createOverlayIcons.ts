import {
  h,
  inject,
  provide,
  type Component,
  type InjectionKey,
  type VNode,
} from 'vue';
import { OverlayIcon } from '../components/OverlayIcon';

/** Default glyph, size and stroke width for each icon name of an overlay. */
export type OverlayIconDefaults<K extends string> = Record<
  K,
  { glyph: readonly string[]; size: number; strokeWidth?: number }
>;

/** What {@link createOverlayIcons} returns for one overlay. */
export interface OverlayIconSet<K extends string> {
  /**
   * Call in the overlay's `setup` with a getter for its `icons` prop, so
   * control components rendered inside it pick the overrides up.
   */
  provideIcons: (
    icons: () => Partial<Record<K, Component>> | undefined,
  ) => void;

  /**
   * Call in a control component's `setup`. The returned renderer draws the
   * component's own icon when given, else the nearest overlay's entry for
   * `name`, else the default.
   */
  useIcon: () => (name: K, own?: Component) => VNode;
}

/**
 * Builds the icon override machinery of an overlay from its default icons:
 * `provideIcons` for the overlay and `useIcon` for its buttons. The lightbox
 * and the players are built on it; use it to give a custom overlay the same
 * `icons` prop.
 *
 * Overrides are rendered as given, so their size is up to whoever passes
 * them.
 *
 * @typeParam K - Union of the icon names the overlay draws.
 * @param defaults - One entry per name, drawn when neither the button nor the
 * overlay overrides that icon.
 * @returns `provideIcons` for the overlay and `useIcon` for its buttons. Create
 * the set once, at module level: each call makes its own injection key, so a
 * button only sees an overlay that provided through the same set.
 *
 * @example
 * ```ts
 * import { createOverlayIcons, kIconX } from '@reelkit/vue';
 *
 * const { provideIcons, useIcon } = createOverlayIcons<'close'>({
 *   close: { glyph: kIconX, size: 24 },
 * });
 *
 * // In the overlay's setup:
 * provideIcons(() => props.icons);
 *
 * // In a button's setup:
 * const icon = useIcon();
 * return () => h('button', { 'aria-label': 'Close' }, [icon('close')]);
 * ```
 */
export function createOverlayIcons<K extends string>(
  defaults: OverlayIconDefaults<K>,
): OverlayIconSet<K> {
  const key: InjectionKey<() => Partial<Record<K, Component>> | undefined> =
    Symbol('rk-overlay-icons');

  return {
    provideIcons: (icons) => provide(key, icons),
    useIcon: () => {
      const inherited = inject(key, () => undefined);
      return (name, own) => {
        const icon = own ?? inherited()?.[name];
        return icon ? h(icon) : h(OverlayIcon, defaults[name]);
      };
    },
  };
}
